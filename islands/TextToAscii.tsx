// deno-lint-ignore-file react-no-danger -- HTML output is generated locally by ansi-engine with escaped glyphs.
import { useEffect, useMemo, useRef, useState } from "preact/hooks";
import { sounds } from "../utils/sounds.ts";
import { analytics } from "../utils/analytics.ts";
import { SimpleTypeWriter } from "../utils/simple-typewriter.js";
import { MagicDropdown } from "../components/MagicDropdown.tsx";
import { TerminalDisplay } from "../components/TerminalDisplay.tsx";
import { CopyMenu } from "../components/CopyMenu.tsx";
import { showToast } from "../components/Toast.tsx";
import { shouldStartAutoTyping } from "./WelcomeModal.tsx";
import {
  ANSI_PALETTES,
  type AnsiArtGrid,
  BORDER_OPTIONS,
  type BorderStyleId,
  gridToHtml,
  PALETTE_MAP,
  type PaletteId,
  type ParsedTdfFont,
  parseTdfFont,
} from "../utils/ansi-engine.ts";
import {
  CURATED_FONT_MAP,
  CURATED_FONTS,
  ensureFontLoaded,
  FONT_CATEGORIES,
  type FontCategory,
  isFontLoaded,
  preloadCuratedFonts,
  renderFontSync,
} from "../utils/figlet-engine.ts";
import { downloadPNG } from "../utils/exportUtils.ts";

const FAVORITES_STORAGE_KEY = "asciifier-fav-fonts-v2";

function loadSavedFavorites(): string[] {
  if (typeof localStorage === "undefined") {
    return ["ansi-no-delay", "ansi-shadow", "doom"];
  }
  try {
    const raw = localStorage.getItem(FAVORITES_STORAGE_KEY);
    if (!raw) return ["ansi-no-delay", "ansi-shadow", "doom"];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((id): id is string => typeof id === "string")
      : [];
  } catch {
    return ["ansi-no-delay", "ansi-shadow", "doom"];
  }
}

export default function TextToAscii() {
  const typewriterRef = useRef<SimpleTypeWriter | null>(null);
  const autoTypeTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const tdfInputRef = useRef<HTMLInputElement>(null);

  const [inputText, setInputText] = useState("ASCIIFIER");
  const [selectedFont, setSelectedFont] = useState("ansi-no-delay");
  const [selectedPalette, setSelectedPalette] = useState<PaletteId>("original");
  const [borderStyle, setBorderStyle] = useState<BorderStyleId>("none");
  const [customTdf, setCustomTdf] = useState<ParsedTdfFont | null>(null);

  // Test All wall + favorites state
  const [showTestAll, setShowTestAll] = useState(false);
  const [wallCategory, setWallCategory] = useState<FontCategory>("all");
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [favorites, setFavorites] = useState<string[]>([
    "ansi-no-delay",
    "ansi-shadow",
    "doom",
  ]);
  const [loadedVersion, setLoadedVersion] = useState(0);
  const [isLoadingActiveFont, setIsLoadingActiveFont] = useState(false);

  // Initialize analytics, favorites, and mechanical typewriter clicks
  useEffect(() => {
    analytics.init();
    setFavorites(loadSavedFavorites());

    if (typeof window !== "undefined") {
      let isMounted = true;
      const typewriter = new SimpleTypeWriter({
        volume: 0.25,
        enabled: true,
      });
      typewriterRef.current = typewriter;

      const resumeAudio = () => {
        if (typewriter.audioContext?.state === "suspended") {
          typewriter.audioContext.resume();
        }
        sounds.init();
        sounds.resume();
        document.removeEventListener("click", resumeAudio);
      };

      typewriter
        .init()
        .then(() => {
          if (!isMounted) return;
          typewriter.attach("#ascii-text-input");
          document.addEventListener("click", resumeAudio);
        })
        .catch(() => {});

      return () => {
        isMounted = false;
        document.removeEventListener("click", resumeAudio);
        typewriter.dispose();
        if (typewriterRef.current === typewriter) {
          typewriterRef.current = null;
        }
      };
    }
  }, []);

  // Optional auto-type demo after welcome modal closes
  useEffect(() => {
    if (!shouldStartAutoTyping.value) return;
    const demoTexts = [
      "ASCIIFIER",
      "SOFTSTACK",
      "NEON BBS",
      "NO DELAY",
      "TEXT ART",
    ];
    const target = demoTexts[Math.floor(Math.random() * demoTexts.length)];
    let idx = 0;

    const tick = () => {
      if (idx < target.length) {
        const ch = target[idx];
        setInputText(target.slice(0, idx + 1));
        if (typewriterRef.current && typewriterRef.current.loaded) {
          typewriterRef.current.play({
            key: ch,
            keyCode: ch.charCodeAt(0),
            which: ch.charCodeAt(0),
          });
        }
        idx++;
        autoTypeTimeoutRef.current = globalThis.setTimeout(tick, 130);
      } else {
        autoTypeTimeoutRef.current = null;
      }
    };

    autoTypeTimeoutRef.current = globalThis.setTimeout(tick, 240);
    shouldStartAutoTyping.value = false;

    return () => {
      if (autoTypeTimeoutRef.current) {
        clearTimeout(autoTypeTimeoutRef.current);
        autoTypeTimeoutRef.current = null;
      }
    };
  }, [shouldStartAutoTyping.value]);

  // Lazy-load active FIGlet font when selected
  useEffect(() => {
    if (selectedFont === "custom-tdf" || isFontLoaded(selectedFont)) {
      setIsLoadingActiveFont(false);
      return;
    }

    let cancelled = false;
    setIsLoadingActiveFont(true);
    ensureFontLoaded(selectedFont).then((ok) => {
      if (cancelled) return;
      setIsLoadingActiveFont(false);
      if (ok) {
        setLoadedVersion((v) => v + 1);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [selectedFont]);

  // Stream-load all curated .flf fonts when opening Test All wall
  useEffect(() => {
    if (!showTestAll) return;
    let cancelled = false;
    const allIds = CURATED_FONTS.map((f) => f.id);
    preloadCuratedFonts(
      allIds,
      () => {
        if (!cancelled) setLoadedVersion((v) => v + 1);
      },
      6,
    );
    return () => {
      cancelled = true;
    };
  }, [showTestAll]);

  const toggleFavorite = (fontId: string) => {
    sounds.toggle();
    setFavorites((prev) => {
      const next = prev.includes(fontId)
        ? prev.filter((id) => id !== fontId)
        : [...prev, fontId];
      try {
        localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage quota issues
      }
      return next;
    });
  };

  const handleShuffle = async () => {
    sounds.click();
    const pool = CURATED_FONTS.filter((f) => f.id !== selectedFont);
    const nextFont = pool[Math.floor(Math.random() * pool.length)] ??
      CURATED_FONTS[0];

    const vibrantPalettes: PaletteId[] = [
      "softstack-neon",
      "sunset",
      "cyber",
      "toxic",
      "vapor",
      "chrome",
      "fire",
      "original",
    ];
    const nextPalette = nextFont.kind === "ansi"
      ? "original"
      : vibrantPalettes[Math.floor(Math.random() * vibrantPalettes.length)];

    setSelectedFont(nextFont.id);
    setSelectedPalette(nextPalette);

    if (!isFontLoaded(nextFont.id)) {
      setIsLoadingActiveFont(true);
      await ensureFontLoaded(nextFont.id);
      setIsLoadingActiveFont(false);
      setLoadedVersion((v) => v + 1);
    }
    sounds.success();
  };

  const handleTdfUpload = async (e: Event) => {
    const input = e.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    try {
      const bytes = new Uint8Array(await file.arrayBuffer());
      const parsed = parseTdfFont(bytes);
      setCustomTdf(parsed);
      setSelectedFont("custom-tdf");
      setSelectedPalette("original");
      setShowTestAll(false);
      sounds.success();
      showToast(`Loaded TheDraw font: ${parsed.name}`, "success");
    } catch (err) {
      sounds.error();
      showToast(
        err instanceof Error ? err.message : "Could not parse .TDF font",
        "error",
      );
    } finally {
      input.value = "";
    }
  };

  // Build dropdown options (custom TDF at top if loaded, then all 42 curated bangers)
  const fontDropdownOptions = useMemo(() => {
    const base = CURATED_FONTS.map((f) => ({
      name: `${favorites.includes(f.id) ? "★ " : ""}${f.name} [${f.badge}]`,
      value: f.id,
    }));
    if (customTdf) {
      return [
        { name: `${customTdf.name} [TDF]`, value: "custom-tdf" },
        ...base,
      ];
    }
    return base;
  }, [favorites, customTdf]);

  // Render active focused banner synchronously from loaded fonts
  const activeGrid: AnsiArtGrid | null = useMemo(() => {
    void loadedVersion;
    if (!inputText.trim()) return null;
    return renderFontSync(selectedFont, inputText, {
      palette: selectedPalette,
      border: borderStyle,
      customTdf,
    });
  }, [
    inputText,
    selectedFont,
    selectedPalette,
    borderStyle,
    customTdf,
    loadedVersion,
  ]);

  const activeHtml = useMemo(
    () => (activeGrid ? gridToHtml(activeGrid) : ""),
    [activeGrid],
  );

  const activeFontMeta = selectedFont === "custom-tdf"
    ? { name: customTdf?.name || "Custom TDF", badge: "TDF" }
    : CURATED_FONT_MAP[selectedFont] ?? CURATED_FONTS[0];

  const activePaletteMeta = PALETTE_MAP[selectedPalette] ?? ANSI_PALETTES[0];
  const isCurrentFav = favorites.includes(selectedFont);

  // Filtered fonts for the Test All wall
  const wallFonts = useMemo(() => {
    return CURATED_FONTS.filter((f) => {
      if (favoritesOnly && !favorites.includes(f.id)) return false;
      if (wallCategory !== "all" && f.category !== wallCategory) return false;
      return true;
    });
  }, [wallCategory, favoritesOnly, favorites]);

  const loadedCount = useMemo(() => {
    void loadedVersion;
    return CURATED_FONTS.filter((f) => isFontLoaded(f.id)).length;
  }, [loadedVersion]);

  const safeFilename = `${inputText || "ascii"}-${activeFontMeta.name}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "") || "ascii-art";

  return (
    <div class="max-w-6xl mx-auto px-2 sm:px-4 py-3 sm:py-6 space-y-4 sm:space-y-6">
      {/* Hidden TheDraw .TDF file input */}
      <input
        ref={tdfInputRef}
        type="file"
        accept=".tdf,.TDF"
        class="hidden"
        onChange={handleTdfUpload}
      />

      {/* Top Input + Shuffle + Test All Bar */}
      <div class="flex flex-col md:flex-row items-stretch gap-3">
        <div class="relative flex-1">
          <input
            id="ascii-text-input"
            type="text"
            value={inputText}
            onInput={(e) => {
              setInputText((e.target as HTMLInputElement).value);
            }}
            placeholder="Type a banner phrase..."
            maxLength={30}
            aria-label="Banner text"
            class="w-full px-4 py-3 sm:px-6 sm:py-4 pr-16 border-3 sm:border-4 rounded-2xl font-mono text-lg sm:text-xl md:text-2xl font-black focus:outline-none transition-all shadow-brutal"
            style="background-color: var(--color-secondary, #FBF1E4); border-color: var(--color-border, #1E1714); color: var(--color-text, #1E1714);"
          />
          <span
            class="absolute right-4 top-1/2 -translate-y-1/2 font-mono font-black text-xs sm:text-sm opacity-75"
            style="color: var(--color-text, #1E1714);"
          >
            {inputText.length}/30
          </span>
        </div>

        <div class="flex gap-2.5">
          <button
            type="button"
            onClick={handleShuffle}
            onMouseEnter={() => sounds.hover()}
            class="flex-1 md:flex-none px-4 sm:px-5 py-3 border-3 sm:border-4 rounded-2xl font-mono font-black text-xs sm:text-sm shadow-brutal hover:shadow-brutal-lg hover:-translate-y-0.5 transition-all active:scale-95 whitespace-nowrap"
            style="background-color: #FFD84D; color: #1E1714; border-color: var(--color-border, #1E1714);"
            title="Roll a random curated banger font & palette"
          >
            SHUFFLE
          </button>

          <button
            type="button"
            onClick={() => {
              sounds.toggle();
              setShowTestAll((prev) => !prev);
            }}
            onMouseEnter={() => sounds.hover()}
            class="flex-1 md:flex-none px-4 sm:px-5 py-3 border-3 sm:border-4 rounded-2xl font-mono font-black text-xs sm:text-sm shadow-brutal hover:shadow-brutal-lg hover:-translate-y-0.5 transition-all active:scale-95 whitespace-nowrap"
            style={showTestAll
              ? "background-color: var(--color-accent, #FF4FA3); color: #1E1714; border-color: var(--color-border, #1E1714);"
              : "background-color: var(--color-secondary, #FBF1E4); color: var(--color-text, #1E1714); border-color: var(--color-border, #1E1714);"}
            title="Preview text across all 42 curated fonts simultaneously"
          >
            {showTestAll
              ? "BACK TO STAGE"
              : `TEST ALL (${CURATED_FONTS.length})`}
          </button>
        </div>
      </div>

      {/* Quick ANSI Palette Swap Bar */}
      <div
        class="p-2.5 sm:p-3 border-3 rounded-2xl shadow-brutal flex flex-wrap items-center gap-1.5 sm:gap-2"
        style="background-color: var(--color-secondary, #FBF1E4); border-color: var(--color-border, #1E1714);"
      >
        <span
          class="font-mono text-[10px] sm:text-xs font-black uppercase tracking-wider px-1.5 opacity-75"
          style="color: var(--color-text, #1E1714);"
        >
          Palette
        </span>
        {ANSI_PALETTES.map((pal) => {
          const isActive = selectedPalette === pal.id;
          return (
            <button
              type="button"
              key={pal.id}
              onClick={() => {
                sounds.click();
                setSelectedPalette(pal.id);
              }}
              onMouseEnter={() => sounds.hover()}
              class={`px-2.5 py-1.5 rounded-xl border-2 font-mono text-[11px] sm:text-xs font-black transition-all active:scale-95 flex items-center gap-1.5 ${
                isActive ? "-translate-y-0.5" : "opacity-85 hover:opacity-100"
              }`}
              style={isActive
                ? `background-color: #1E1714; color: #FFFEF7; border-color: #1E1714; box-shadow: 2px 2px 0 var(--color-accent, #FF4FA3);`
                : `background-color: var(--color-base-solid, #FFFEF7); color: var(--color-text, #1E1714); border-color: var(--color-border, #1E1714);`}
              title={`Switch to ${pal.name} palette`}
            >
              <span
                class="w-3 h-3 rounded-full border border-[#1E1714]/40 flex-shrink-0"
                style={`background: ${pal.swatch};`}
                aria-hidden="true"
              />
              <span>{pal.shortName}</span>
            </button>
          );
        })}
      </div>

      {/* FOCUSED SINGLE-STAGE MODE */}
      {!showTestAll && (
        <>
          {/* Font + Border + Favorite + .TDF Bar */}
          <div class="grid grid-cols-1 sm:grid-cols-12 gap-3 items-stretch">
            <div class="sm:col-span-6">
              <MagicDropdown
                label="Font"
                options={fontDropdownOptions}
                value={selectedFont}
                onChange={(val) => {
                  setSelectedFont(val);
                  analytics.trackAsciiGenerated(val, selectedPalette, true);
                }}
              />
            </div>

            <div class="sm:col-span-3">
              <MagicDropdown
                label="Frame"
                options={BORDER_OPTIONS}
                value={borderStyle}
                onChange={(val) => setBorderStyle(val as BorderStyleId)}
              />
            </div>

            <div class="sm:col-span-3 flex gap-2">
              {selectedFont !== "custom-tdf" && (
                <button
                  type="button"
                  onClick={() => toggleFavorite(selectedFont)}
                  onMouseEnter={() => sounds.hover()}
                  class="flex-1 min-h-[44px] px-3 py-2 border-3 sm:border-4 rounded-xl sm:rounded-2xl font-mono font-black text-xs sm:text-sm shadow-brutal hover:shadow-brutal-lg hover:-translate-y-0.5 transition-all active:scale-95"
                  style={isCurrentFav
                    ? "background-color: #FFD84D; color: #1E1714; border-color: var(--color-border, #1E1714);"
                    : "background-color: var(--color-secondary, #FBF1E4); color: var(--color-text, #1E1714); border-color: var(--color-border, #1E1714);"}
                  title="Star font to favorites"
                >
                  {isCurrentFav ? "★ SAVED" : "☆ STAR"}
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  sounds.click();
                  tdfInputRef.current?.click();
                }}
                onMouseEnter={() => sounds.hover()}
                class="flex-1 min-h-[44px] px-3 py-2 border-3 sm:border-4 rounded-xl sm:rounded-2xl font-mono font-black text-xs sm:text-sm shadow-brutal hover:shadow-brutal-lg hover:-translate-y-0.5 transition-all active:scale-95"
                style="background-color: var(--color-secondary, #FBF1E4); color: var(--color-text, #1E1714); border-color: var(--color-border, #1E1714);"
                title="Load a classic TheDraw .TDF ANSI font file"
              >
                + .TDF
              </button>
            </div>
          </div>

          {/* Unified Output Stage */}
          <TerminalDisplay
            content={activeGrid?.plain ?? ""}
            htmlContent={activeHtml || undefined}
            ansiGrid={activeGrid}
            isLoading={isLoadingActiveFont}
            filename={safeFilename}
            badge={`${activeFontMeta.name} · ${activePaletteMeta.shortName}`}
            terminalPath="~/stage/banner.ans"
            onShuffle={handleShuffle}
            shuffleLabel="SHUFFLE FONT"
            showShuffleButton
            glowColor={activePaletteMeta.glow}
            emptyState={
              <div class="text-center font-mono text-sm text-[#9DE8C7]/70 px-4">
                Type a phrase above to fire the FIGlet + ANSI engine.
              </div>
            }
          />
        </>
      )}

      {/* LIVE "TEST ALL" WALL WITH CATEGORY + FAVORITES FILTER */}
      {showTestAll && (
        <div class="space-y-4">
          {/* Wall Filter Toolbar */}
          <div class="flex flex-wrap items-center justify-between gap-2.5">
            <div class="flex flex-wrap items-center gap-1.5 sm:gap-2">
              {FONT_CATEGORIES.map((cat) => {
                const active = !favoritesOnly && wallCategory === cat.id;
                return (
                  <button
                    type="button"
                    key={cat.id}
                    onClick={() => {
                      sounds.click();
                      setFavoritesOnly(false);
                      setWallCategory(cat.id);
                    }}
                    class="px-3 py-1.5 rounded-xl border-2 font-mono text-xs font-black transition-all active:scale-95"
                    style={active
                      ? "background-color: var(--color-accent, #FF4FA3); color: #1E1714; border-color: var(--color-border, #1E1714);"
                      : "background-color: var(--color-secondary, #FBF1E4); color: var(--color-text, #1E1714); border-color: var(--color-border, #1E1714);"}
                  >
                    {cat.label}
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() => {
                  sounds.toggle();
                  setFavoritesOnly((prev) => !prev);
                }}
                class="px-3 py-1.5 rounded-xl border-2 font-mono text-xs font-black transition-all active:scale-95"
                style={favoritesOnly
                  ? "background-color: #FFD84D; color: #1E1714; border-color: var(--color-border, #1E1714);"
                  : "background-color: var(--color-base-solid, #FFFEF7); color: var(--color-text, #1E1714); border-color: var(--color-border, #1E1714);"}
              >
                ★ Favorites ({favorites.length})
              </button>
            </div>

            <span
              class="font-mono text-xs font-bold opacity-75"
              style="color: var(--color-text, #1E1714);"
            >
              {loadedCount}/{CURATED_FONTS.length} fonts ready
            </span>
          </div>

          {wallFonts.length === 0
            ? (
              <div
                class="p-10 text-center border-3 rounded-2xl font-mono text-sm font-bold shadow-brutal"
                style="background-color: var(--color-secondary, #FBF1E4); border-color: var(--color-border, #1E1714); color: var(--color-text, #1E1714);"
              >
                No starred fonts yet — tap the star on any card to collect
                keepers.
              </div>
            )
            : (
              <div class="space-y-4">
                {wallFonts.map((font) => {
                  const previewText = inputText.trim() || "ASCIIFIER";
                  const grid = renderFontSync(font.id, previewText, {
                    palette: selectedPalette,
                    border: borderStyle,
                  });
                  const html = grid ? gridToHtml(grid) : "";
                  const isFav = favorites.includes(font.id);
                  const isSelected = selectedFont === font.id;
                  const cardFilename = `${previewText}-${font.name}`
                    .toLowerCase()
                    .replace(/[^a-z0-9]+/g, "-");

                  return (
                    <div
                      key={font.id}
                      class="rounded-2xl border-3 overflow-visible shadow-brutal transition-all"
                      style={`background-color: #0D0B14; border-color: ${
                        isSelected
                          ? "var(--color-accent, #FF4FA3)"
                          : "var(--color-border, #1E1714)"
                      };`}
                    >
                      {/* Card Header */}
                      <div
                        class="px-4 py-2.5 border-b-2 rounded-t-[13px] flex flex-wrap items-center justify-between gap-2"
                        style="background-color: #161224; border-color: rgba(255,255,255,0.1);"
                      >
                        <div class="flex items-center gap-2">
                          <span class="font-mono font-black text-sm text-[#FFFEF7]">
                            {font.name}
                          </span>
                          <span class="px-1.5 py-0.5 rounded font-mono text-[10px] font-black uppercase bg-[#241D38] text-[#FF85C2] border border-[#FF4FA3]/40">
                            {font.badge}
                          </span>
                          {isSelected && (
                            <span class="px-1.5 py-0.5 rounded font-mono text-[10px] font-black uppercase bg-[#2BFF88] text-[#0D0B14]">
                              ACTIVE
                            </span>
                          )}
                        </div>

                        <div class="flex flex-wrap items-center gap-1.5">
                          {grid && (
                            <CopyMenu
                              plainText={grid.plain}
                              htmlContent={html}
                              grid={grid}
                              filename={cardFilename}
                              title={font.name}
                              compact
                              align="right"
                            />
                          )}

                          {grid && (
                            <button
                              type="button"
                              onClick={() =>
                                downloadPNG(
                                  ".ascii-display",
                                  cardFilename,
                                  grid,
                                  true,
                                )}
                              class="px-2.5 py-1.5 rounded-lg border-2 font-mono text-xs font-black transition-all active:scale-95"
                              style="background-color: var(--color-secondary, #FBF1E4); color: #1E1714; border-color: #1E1714;"
                              title="Save PNG image"
                            >
                              PNG
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => {
                              sounds.click();
                              setSelectedFont(font.id);
                              setShowTestAll(false);
                            }}
                            class="px-2.5 py-1.5 rounded-lg border-2 font-mono text-xs font-black transition-all active:scale-95"
                            style="background-color: #38F2FF; color: #1E1714; border-color: #1E1714;"
                          >
                            USE FONT
                          </button>

                          <button
                            type="button"
                            onClick={() => toggleFavorite(font.id)}
                            aria-label={`Favorite ${font.name}`}
                            class="px-2.5 py-1.5 rounded-lg border-2 font-mono text-xs font-black transition-all active:scale-95"
                            style={isFav
                              ? "background-color: #FFD84D; color: #1E1714; border-color: #1E1714;"
                              : "background-color: #241D38; color: #FFFEF7; border-color: rgba(255,255,255,0.25);"}
                            title={isFav
                              ? "Remove from favorites"
                              : "Add to favorites"}
                          >
                            {isFav ? "★" : "☆"}
                          </button>
                        </div>
                      </div>

                      {/* Card Render Preview */}
                      <div class="p-4 overflow-x-auto custom-scrollbar">
                        {grid
                          ? (
                            <pre
                              class="ascii-display font-mono text-xs sm:text-sm leading-tight font-bold"
                              style="color: #2BFF88; text-shadow: -0.5px 0 1px rgba(255,79,163,0.25), 0.5px 0 1px rgba(56,242,255,0.25);"
                              dangerouslySetInnerHTML={{ __html: html }}
                            />
                          )
                          : (
                            <div class="font-mono text-xs text-[#9DE8C7]/60 py-4">
                              Loading font...
                            </div>
                          )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
        </div>
      )}
    </div>
  );
}
