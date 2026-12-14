// ===================================================================
// TEXT FORGE VIEW - In-Panel FIGlet + TheDraw ANSI Color Studio
// ===================================================================
// All 42 curated fonts (6 native full-color BBS ANSI + 36 .flf FIGlet),
// custom .TDF upload, 11 ANSI palettes, 6 borders, favorites, live
// Test All (42) wall, Cherry MX typewriter clicks, and 6-format copy
// — unified inside the single obsidian CRT terminal panel.
// deno-lint-ignore-file react-no-danger -- HTML output is generated locally by ansi-engine with escaped glyphs.

import { useEffect, useMemo, useRef, useState } from "preact/hooks";
import { sounds } from "../utils/sounds.ts";
import { analytics } from "../utils/analytics.ts";
import { SimpleTypeWriter } from "../utils/simple-typewriter.js";
import { CopyMenu } from "./CopyMenu.tsx";
import { showToast } from "./Toast.tsx";
import { TuiButton } from "./TuiPrimitives.tsx";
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
import { downloadPNG, downloadText } from "../utils/exportUtils.ts";

const FAVORITES_STORAGE_KEY = "asciifier-fav-fonts-v2";

type BannerFx = "hexglow" | "neon" | "chroma" | "crt" | "raw";

const FX_CYCLE: { id: BannerFx; label: string }[] = [
  { id: "hexglow", label: "HEXGLOW" },
  { id: "neon", label: "NEON" },
  { id: "chroma", label: "CHROMA" },
  { id: "crt", label: "CRT" },
  { id: "raw", label: "RAW" },
];

function getBannerFxStyle(fx: BannerFx): string {
  switch (fx) {
    case "hexglow":
      return "filter: saturate(1.16) brightness(1.06); text-shadow: -0.6px 0 1px rgba(255, 107, 157, 0.4), 0.6px 0 1px rgba(110, 231, 249, 0.4), 0 0 10px rgba(255, 107, 157, 0.22);";
    case "neon":
      return "filter: saturate(1.6) brightness(1.14); text-shadow: 0 0 4px currentColor, 0 0 12px currentColor;";
    case "chroma":
      return "filter: saturate(1.7) contrast(1.2); text-shadow: -2px 0 2px rgba(255, 79, 163, 0.85), 2px 0 2px rgba(56, 242, 255, 0.85);";
    case "crt":
      return "filter: saturate(1.18) contrast(1.1); text-shadow: 0 0 3px currentColor, 0 0 8px rgba(43, 255, 136, 0.32);";
    case "raw":
    default:
      return "filter: none; text-shadow: none;";
  }
}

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

interface TextForgeViewProps {
  blocked?: boolean;
  onTelemetry?: (text: string) => void;
}

export function TextForgeView(
  { blocked = false, onTelemetry }: TextForgeViewProps,
) {
  const typewriterRef = useRef<SimpleTypeWriter | null>(null);
  const tdfInputRef = useRef<HTMLInputElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const [stageWidth, setStageWidth] = useState(860);

  const [inputText, setInputText] = useState("ASCIIFIER");
  const [selectedFont, setSelectedFont] = useState("ansi-no-delay");
  const [selectedPalette, setSelectedPalette] = useState<PaletteId>(
    "asciifier",
  );
  const [borderStyle, setBorderStyle] = useState<BorderStyleId>("none");
  const [customTdf, setCustomTdf] = useState<ParsedTdfFont | null>(null);

  const [showTestAll, setShowTestAll] = useState(false);
  const [showFontDrawer, setShowFontDrawer] = useState(false);
  const [fontFilter, setFontFilter] = useState("");
  const [wallCategory, setWallCategory] = useState<FontCategory>("all");
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [favorites, setFavorites] = useState<string[]>([
    "ansi-no-delay",
    "ansi-shadow",
    "doom",
  ]);
  const [loadedVersion, setLoadedVersion] = useState(0);
  const [isLoadingActiveFont, setIsLoadingActiveFont] = useState(false);
  const [zoom, setZoom] = useState(100);
  const [fx, setFx] = useState<BannerFx>("hexglow");

  // Mechanical typewriter audio on text prompt
  useEffect(() => {
    analytics.init();
    setFavorites(loadSavedFavorites());

    if (typeof window !== "undefined") {
      let isMounted = true;
      const typewriter = new SimpleTypeWriter({
        volume: 0.22,
        enabled: !sounds.isMuted(),
      });
      typewriterRef.current = typewriter;

      const resumeAudio = () => {
        typewriter.enabled = !sounds.isMuted();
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

  // Track stage width so wide ANSI/FIGlet banners auto-fit cleanly on mobile & desktop
  useEffect(() => {
    const el = stageRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const update = () => setStageWidth(Math.max(260, el.clientWidth - 28));
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [showTestAll]);

  // Lazy-load active .flf font when selected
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
      if (ok) setLoadedVersion((v) => v + 1);
    });

    return () => {
      cancelled = true;
    };
  }, [selectedFont]);

  // Preload fonts when opening the 42-font Test All Wall
  useEffect(() => {
    if (!showTestAll) return;
    let cancelled = false;
    preloadCuratedFonts(
      CURATED_FONTS.map((f) => f.id),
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
        // Ignore storage errors
      }
      return next;
    });
  };

  const stepFont = (delta: number) => {
    const idx = CURATED_FONTS.findIndex((f) => f.id === selectedFont);
    const start = idx >= 0 ? idx : 0;
    const next = CURATED_FONTS[
      (start + delta + CURATED_FONTS.length) % CURATED_FONTS.length
    ];
    if (next) {
      setSelectedFont(next.id);
      analytics.trackAsciiGenerated(next.id, selectedPalette, true);
    }
  };

  const handleShuffle = async () => {
    sounds.click();
    const pool = CURATED_FONTS.filter((f) => f.id !== selectedFont);
    const nextFont = pool[Math.floor(Math.random() * pool.length)] ??
      CURATED_FONTS[0];
    const palettes: PaletteId[] = [
      "asciifier",
      "softstack-neon",
      "sunset",
      "cyber",
      "toxic",
      "vapor",
      "chrome",
      "fire",
      "amber",
    ];
    const nextPalette = nextFont.kind === "ansi"
      ? "original"
      : palettes[Math.floor(Math.random() * palettes.length)];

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

  const cycleBorder = () => {
    const idx = BORDER_OPTIONS.findIndex((b) => b.value === borderStyle);
    const next = BORDER_OPTIONS[(idx + 1) % BORDER_OPTIONS.length];
    setBorderStyle(next.value);
  };

  const cycleFx = () => {
    const idx = FX_CYCLE.findIndex((item) => item.id === fx);
    setFx(FX_CYCLE[(idx + 1) % FX_CYCLE.length].id);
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
      setShowFontDrawer(false);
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

  // Mode keyboard shortcuts when not typing in input
  useEffect(() => {
    if (blocked) return;
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" || target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      if (e.key === "ArrowLeft") {
        e.preventDefault();
        sounds.keyTick();
        stepFont(-1);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        sounds.keyTick();
        stepFont(1);
      } else if (e.key.toLowerCase() === "r") {
        e.preventDefault();
        handleShuffle();
      } else if (e.key.toLowerCase() === "w") {
        e.preventDefault();
        sounds.toggle();
        setShowTestAll((v) => !v);
      }
    };
    globalThis.addEventListener("keydown", onKey);
    return () => globalThis.removeEventListener("keydown", onKey);
  }, [blocked, selectedFont, selectedPalette]);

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

  useEffect(() => {
    onTelemetry?.(
      `${activeFontMeta.name} [${activeFontMeta.badge}] · ${activePaletteMeta.shortName.toUpperCase()}`,
    );
  }, [activeFontMeta.name, activePaletteMeta.shortName]);

  const drawerFonts = useMemo(() => {
    const q = fontFilter.trim().toLowerCase();
    return CURATED_FONTS.filter((f) => {
      if (favoritesOnly && !favorites.includes(f.id)) return false;
      if (wallCategory !== "all" && f.category !== wallCategory) return false;
      if (
        q && !f.name.toLowerCase().includes(q) &&
        !f.badge.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [wallCategory, favoritesOnly, favorites, fontFilter]);

  const loadedCount = useMemo(() => {
    void loadedVersion;
    return CURATED_FONTS.filter((f) => isFontLoaded(f.id)).length;
  }, [loadedVersion]);

  const safeFilename = `${inputText || "ascii"}-${activeFontMeta.name}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "") || "ascii-banner";

  const activeFxLabel = FX_CYCLE.find((i) => i.id === fx)?.label ?? "HEXGLOW";

  return (
    <div class="flex-1 min-h-0 flex flex-col relative">
      <input
        ref={tdfInputRef}
        type="file"
        accept=".tdf,.TDF"
        class="hidden"
        onChange={handleTdfUpload}
      />

      {/* Top In-Panel Terminal Prompt Bar */}
      <div
        class="shrink-0 border-b px-3 sm:px-4 py-2 flex flex-wrap items-center gap-2"
        style="border-color: var(--crt-border-subtle); background: rgba(255, 255, 255, 0.02);"
      >
        <div
          class="flex-1 min-w-[180px] flex items-center gap-2 px-2.5 py-1.5 rounded-lg border focus-within:border-[var(--crt-accent)] transition-colors"
          style="background: rgba(0, 0, 0, 0.45); border-color: var(--crt-border-subtle);"
        >
          <span
            class="font-mono font-black text-xs sm:text-sm shrink-0"
            style="color: var(--crt-accent, #FF6B9D);"
            aria-hidden="true"
          >
            &gt;
          </span>
          <input
            ref={inputRef}
            id="ascii-text-input"
            type="text"
            value={inputText}
            onInput={(e) => {
              if (typewriterRef.current) {
                typewriterRef.current.enabled = !sounds.isMuted();
              }
              setInputText((e.target as HTMLInputElement).value);
            }}
            placeholder="type banner phrase..."
            maxLength={30}
            aria-label="Banner text"
            class="tui-bare-input flex-1 min-w-0 bg-transparent font-mono font-black text-sm sm:text-base tracking-wide focus:outline-none placeholder:opacity-40"
            style="color: var(--crt-ink, #FFF7EE);"
          />
          <span
            class="font-mono text-[10px] font-bold opacity-55 shrink-0 tabular-nums"
            style="color: var(--crt-ink-muted);"
          >
            {inputText.length}/30
          </span>
        </div>

        {/* Font Stepper & Drawer Trigger */}
        <div
          class="inline-flex items-center rounded-lg border overflow-hidden font-mono text-[11px] sm:text-xs"
          style="border-color: var(--crt-border-subtle); background: rgba(255, 255, 255, 0.03);"
        >
          <button
            type="button"
            onClick={() => {
              sounds.click();
              stepFont(-1);
            }}
            class="px-2 py-1.5 hover:bg-white/10 font-bold"
            style="color: var(--crt-secondary);"
            aria-label="Previous font"
            title="Previous font (←)"
          >
            ◀
          </button>
          <button
            type="button"
            onClick={() => {
              sounds.click();
              setShowFontDrawer((v) => !v);
            }}
            class="px-2.5 py-1.5 hover:bg-white/10 font-black flex items-center gap-1.5"
            style="color: var(--crt-ink);"
            title="Browse all 42 fonts"
          >
            <span class="truncate max-w-[110px] sm:max-w-[140px]">
              {activeFontMeta.name}
            </span>
            <span
              class="text-[9px] px-1 py-0.5 rounded font-black"
              style="background: rgba(255, 107, 157, 0.2); color: var(--crt-accent);"
            >
              {activeFontMeta.badge}
            </span>
            <span class="opacity-60 text-[10px]">
              {showFontDrawer ? "▴" : "▾"}
            </span>
          </button>
          <button
            type="button"
            onClick={() => {
              sounds.click();
              stepFont(1);
            }}
            class="px-2 py-1.5 hover:bg-white/10 font-bold"
            style="color: var(--crt-secondary);"
            aria-label="Next font"
            title="Next font (→)"
          >
            ▶
          </button>
        </div>

        <div class="flex items-center gap-1.5">
          <TuiButton
            size="xs"
            tone="secondary"
            hotkey="R"
            onClick={handleShuffle}
            title="Roll a random curated font + palette (R)"
          >
            SHUFFLE
          </TuiButton>
          <TuiButton
            size="xs"
            tone="accent"
            active={showTestAll}
            hotkey="W"
            onClick={() => {
              setShowFontDrawer(false);
              setShowTestAll((v) => !v);
            }}
            title="Compare phrase across all 42 fonts (W)"
          >
            {showTestAll ? "STAGE" : `WALL (${CURATED_FONTS.length})`}
          </TuiButton>
          {selectedFont !== "custom-tdf" && (
            <TuiButton
              size="xs"
              active={isCurrentFav}
              tone="secondary"
              onClick={() => toggleFavorite(selectedFont)}
              title={isCurrentFav ? "Remove font star" : "Star font"}
            >
              {isCurrentFav ? "★" : "☆"}
            </TuiButton>
          )}
          <TuiButton
            size="xs"
            onClick={() => tdfInputRef.current?.click()}
            title="Load a classic TheDraw .TDF ANSI font"
          >
            +.TDF
          </TuiButton>
        </div>
      </div>

      {/* Collapsible In-Terminal Font Browser Drawer */}
      {showFontDrawer && !showTestAll && (
        <div
          class="shrink-0 border-b px-3 sm:px-4 py-2.5 space-y-2 max-h-[42%] overflow-y-auto custom-scrollbar"
          style="border-color: var(--crt-accent); background: rgba(14, 13, 22, 0.96);"
        >
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div class="flex flex-wrap items-center gap-1">
              {FONT_CATEGORIES.map((cat) => (
                <TuiButton
                  key={cat.id}
                  size="xs"
                  active={!favoritesOnly && wallCategory === cat.id}
                  onClick={() => {
                    setFavoritesOnly(false);
                    setWallCategory(cat.id);
                  }}
                >
                  {cat.label}
                </TuiButton>
              ))}
              <TuiButton
                size="xs"
                tone="secondary"
                active={favoritesOnly}
                onClick={() => setFavoritesOnly((v) => !v)}
              >
                ★ ({favorites.length})
              </TuiButton>
            </div>
            <input
              type="search"
              value={fontFilter}
              onInput={(e) =>
                setFontFilter((e.target as HTMLInputElement).value)}
              placeholder="filter fonts..."
              aria-label="Filter fonts"
              class="px-2 py-1 rounded border bg-black/50 font-mono text-xs w-36 sm:w-44 focus:outline-none"
              style="border-color: var(--crt-border-subtle); color: var(--crt-ink);"
            />
          </div>

          <div class="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-1">
            {drawerFonts.map((f) => {
              const isSel = f.id === selectedFont;
              const isFav = favorites.includes(f.id);
              return (
                <button
                  type="button"
                  key={f.id}
                  onClick={() => {
                    sounds.click();
                    setSelectedFont(f.id);
                    setShowFontDrawer(false);
                  }}
                  onMouseEnter={() => sounds.hover()}
                  class="px-2 py-1.5 rounded border font-mono text-[11px] font-bold text-left flex items-center justify-between gap-1 transition-all"
                  style={isSel
                    ? "background: var(--crt-accent); color: #0A0B0F; border-color: var(--crt-accent);"
                    : "background: rgba(255,255,255,0.03); color: var(--crt-ink); border-color: var(--crt-border-subtle);"}
                >
                  <span class="truncate">
                    {isFav ? "★ " : ""}
                    {f.name}
                  </span>
                  <span class="text-[9px] opacity-65 shrink-0">{f.badge}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Main CRT Viewport: Focused Banner OR Live 42-Font Wall */}
      {!showTestAll
        ? (
          <div
            ref={stageRef}
            class="flex-1 min-h-0 relative overflow-auto custom-scrollbar flex p-4 sm:p-6"
          >
            {/* Floating Zoom / FX Mini Strip */}
            <div class="absolute top-2.5 right-3 z-10 flex items-center gap-1">
              <TuiButton
                size="xs"
                tone="accent"
                onClick={cycleFx}
                title="Cycle banner phosphor shader"
              >
                FX:{activeFxLabel}
              </TuiButton>
              <TuiButton
                size="xs"
                onClick={() => setZoom((z) => Math.max(50, z - 15))}
                title="Zoom out"
              >
                A-
              </TuiButton>
              <span
                class="font-mono text-[10px] font-bold px-1 opacity-70 tabular-nums"
                style="color: var(--crt-ink-muted);"
              >
                {zoom}%
              </span>
              <TuiButton
                size="xs"
                onClick={() => setZoom((z) => Math.min(200, z + 15))}
                title="Zoom in"
              >
                A+
              </TuiButton>
            </div>

            {isLoadingActiveFont && !activeGrid
              ? (
                <div
                  class="m-auto font-mono text-sm font-bold animate-pulse"
                  style="color: var(--crt-accent);"
                >
                  LOADING FONT ░▒▓█
                </div>
              )
              : activeGrid
              ? (
                <pre
                  class="m-auto ascii-display font-mono font-bold select-text pt-6"
                  style={`font-size: ${
                    Math.max(
                      4.5,
                      Math.min(
                        22,
                        Math.min(
                          17,
                          stageWidth /
                            Math.max(12, activeGrid.width * 0.62),
                        ) * (zoom / 100),
                      ),
                    )
                  }px; line-height: 1.18; color: #2BFF88; ${
                    getBannerFxStyle(fx)
                  }`}
                  dangerouslySetInnerHTML={{ __html: activeHtml }}
                />
              )
              : (
                <p
                  class="m-auto font-mono text-xs sm:text-sm opacity-65 text-center"
                  style="color: var(--crt-ink-muted);"
                >
                  Type a phrase in the prompt above to fire the FIGlet + ANSI
                  engine.
                </p>
              )}
          </div>
        )
        : (
          <div class="flex-1 min-h-0 overflow-y-auto custom-scrollbar p-3 sm:p-4 space-y-3">
            {/* Wall Filter Bar */}
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div class="flex flex-wrap items-center gap-1">
                {FONT_CATEGORIES.map((cat) => (
                  <TuiButton
                    key={cat.id}
                    size="xs"
                    active={!favoritesOnly && wallCategory === cat.id}
                    onClick={() => {
                      setFavoritesOnly(false);
                      setWallCategory(cat.id);
                    }}
                  >
                    {cat.label}
                  </TuiButton>
                ))}
                <TuiButton
                  size="xs"
                  tone="secondary"
                  active={favoritesOnly}
                  onClick={() => setFavoritesOnly((v) => !v)}
                >
                  ★ FAVS ({favorites.length})
                </TuiButton>
              </div>
              <span
                class="font-mono text-[11px] font-bold opacity-70"
                style="color: var(--crt-ink-muted);"
              >
                {loadedCount}/{CURATED_FONTS.length} fonts loaded
              </span>
            </div>

            {drawerFonts.length === 0
              ? (
                <div
                  class="p-8 text-center font-mono text-xs opacity-70 border rounded-xl"
                  style="border-color: var(--crt-border-subtle); color: var(--crt-ink-muted);"
                >
                  No fonts match this filter.
                </div>
              )
              : (
                <div class="space-y-3">
                  {drawerFonts.map((font) => {
                    const previewText = inputText.trim() || "ASCIIFIER";
                    const grid = renderFontSync(font.id, previewText, {
                      palette: selectedPalette,
                      border: borderStyle,
                    });
                    const html = grid ? gridToHtml(grid) : "";
                    const isFav = favorites.includes(font.id);
                    const isSel = selectedFont === font.id;
                    const cardFilename = `${previewText}-${font.name}`
                      .toLowerCase()
                      .replace(/[^a-z0-9]+/g, "-");

                    return (
                      <div
                        key={font.id}
                        class="rounded-xl border overflow-visible transition-colors"
                        style={`background: rgba(16, 15, 24, 0.72); border-color: ${
                          isSel
                            ? "var(--crt-accent)"
                            : "var(--crt-border-subtle)"
                        };`}
                      >
                        <div
                          class="px-3 py-2 border-b flex flex-wrap items-center justify-between gap-2"
                          style="border-color: var(--crt-border-subtle); background: rgba(255, 255, 255, 0.02);"
                        >
                          <div class="flex items-center gap-2 font-mono text-xs">
                            <span
                              class="font-black"
                              style="color: var(--crt-ink);"
                            >
                              {font.name}
                            </span>
                            <span
                              class="px-1.5 py-0.5 rounded text-[9px] font-black uppercase"
                              style="background: rgba(255, 107, 157, 0.16); color: var(--crt-accent);"
                            >
                              {font.badge}
                            </span>
                            {isSel && (
                              <span
                                class="px-1.5 py-0.5 rounded text-[9px] font-black uppercase"
                                style="background: #2BFF88; color: #0A0B0F;"
                              >
                                ACTIVE
                              </span>
                            )}
                          </div>

                          <div class="flex items-center gap-1.5">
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
                              <TuiButton
                                size="xs"
                                onClick={() =>
                                  downloadPNG(
                                    ".ascii-display",
                                    cardFilename,
                                    grid,
                                    true,
                                  )}
                              >
                                PNG
                              </TuiButton>
                            )}
                            <TuiButton
                              size="xs"
                              tone="cyan"
                              onClick={() => {
                                setSelectedFont(font.id);
                                setShowTestAll(false);
                              }}
                            >
                              USE
                            </TuiButton>
                            <TuiButton
                              size="xs"
                              tone="secondary"
                              active={isFav}
                              onClick={() => toggleFavorite(font.id)}
                              ariaLabel={`Favorite ${font.name}`}
                            >
                              {isFav ? "★" : "☆"}
                            </TuiButton>
                          </div>
                        </div>

                        <div class="p-3 overflow-x-auto custom-scrollbar">
                          {grid
                            ? (
                              <pre
                                class="ascii-display font-mono text-[11px] sm:text-xs leading-tight font-bold"
                                style={`color: #2BFF88; ${
                                  getBannerFxStyle(fx)
                                }`}
                                dangerouslySetInnerHTML={{ __html: html }}
                              />
                            )
                            : (
                              <div
                                class="font-mono text-xs opacity-55 py-2"
                                style="color: var(--crt-ink-muted);"
                              >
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

      {/* Bottom In-Panel Palette + Frame + Export Bar */}
      <div
        class="shrink-0 border-t px-2.5 sm:px-4 py-2 flex flex-wrap items-center justify-between gap-2"
        style="border-color: var(--crt-border-subtle); background: rgba(12, 12, 18, 0.92);"
      >
        {/* Palette Swatches */}
        <div class="flex flex-wrap items-center gap-1">
          {ANSI_PALETTES.map((pal) => {
            const isAct = selectedPalette === pal.id;
            return (
              <button
                type="button"
                key={pal.id}
                onClick={() => {
                  sounds.click();
                  setSelectedPalette(pal.id);
                }}
                onMouseEnter={() => sounds.hover()}
                title={`Switch to ${pal.name} palette`}
                class="px-2 py-1 rounded-md border font-mono text-[10px] font-black flex items-center gap-1 transition-all active:scale-95"
                style={isAct
                  ? "background: var(--crt-ink); color: #0A0B0F; border-color: var(--crt-ink);"
                  : "background: rgba(255,255,255,0.03); color: var(--crt-ink); border-color: var(--crt-border-subtle);"}
              >
                <span
                  class="w-2.5 h-2.5 rounded-full shrink-0 border border-black/40"
                  style={`background: ${pal.swatch};`}
                  aria-hidden="true"
                />
                <span>{pal.shortName}</span>
              </button>
            );
          })}
        </div>

        {/* Border + Export */}
        <div class="flex flex-wrap items-center gap-1.5 ml-auto">
          <TuiButton
            size="xs"
            onClick={cycleBorder}
            title="Cycle ASCII box frame around banner"
          >
            BOX:{borderStyle.toUpperCase()}
          </TuiButton>

          {activeGrid && (
            <>
              <TuiButton
                size="xs"
                onClick={() =>
                  downloadText(activeGrid.plain, activeHtml, safeFilename)}
              >
                TXT
              </TuiButton>
              <TuiButton
                size="xs"
                onClick={() =>
                  downloadPNG(
                    ".ascii-display",
                    safeFilename,
                    activeGrid,
                    fx !== "raw",
                  )}
              >
                PNG
              </TuiButton>
              <CopyMenu
                plainText={activeGrid.plain}
                htmlContent={activeHtml || undefined}
                grid={activeGrid}
                filename={safeFilename}
                title={`${activeFontMeta.name} Banner`}
                openUp
                compact
                glow={fx !== "raw"}
              />
            </>
          )}
        </div>
      </div>
    </div>
  );
}
