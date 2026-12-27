// ===================================================================
// TEXT FORGE VIEW - In-Panel FIGlet + TheDraw ANSI Color Studio
// ===================================================================
// All 42 curated fonts (6 native full-color BBS ANSI + 36 .flf FIGlet),
// custom .TDF upload, 11 ANSI palettes via terminal picker, 6 borders,
// favorites, live Test All (42) wall, Cherry MX typewriter clicks,
// and 6-format copy — compressed into pure terminal grammar.

import { useEffect, useMemo, useRef, useState } from "preact/hooks";
import { sounds } from "../utils/sounds.ts";
import { analytics } from "../utils/analytics.ts";
import { SimpleTypeWriter } from "../utils/simple-typewriter.js";
import { CopyMenu } from "./CopyMenu.tsx";
import { showToast } from "./Toast.tsx";
import { TuiFitArt } from "./TuiFitArt.tsx";
import { type TteEffectId } from "../utils/tte-reveal.ts";
import {
  TuiButton,
  TuiDivider,
  TuiSelect,
  type TuiSelectOption,
} from "./TuiPrimitives.tsx";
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
  { id: "hexglow", label: "hexglow" },
  { id: "neon", label: "neon" },
  { id: "chroma", label: "chroma" },
  { id: "crt", label: "crt" },
  { id: "raw", label: "raw" },
];

const PALETTE_SELECT_OPTIONS: TuiSelectOption<PaletteId>[] = ANSI_PALETTES.map(
  (p) => ({
    value: p.id,
    label: p.shortName.toLowerCase(),
    ansiColors: [p.stops[0], p.stops[p.stops.length - 1] ?? p.stops[0]],
  }),
);

const BORDER_SELECT_OPTIONS: TuiSelectOption<BorderStyleId>[] = BORDER_OPTIONS
  .map((b) => ({
    value: b.value,
    label: b.name.toLowerCase(),
  }));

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
  tteEffect?: TteEffectId;
  blocked?: boolean;
  onTelemetry?: (text: string) => void;
}

export function TextForgeView(
  { tteEffect = "off", blocked = false, onTelemetry }: TextForgeViewProps,
) {
  const typewriterRef = useRef<SimpleTypeWriter | null>(null);
  const tdfInputRef = useRef<HTMLInputElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const [inputText, setInputText] = useState("ASCIIFIER");
  const [selectedFont, setSelectedFont] = useState("ansi-no-delay");
  const [selectedPalette, setSelectedPalette] = useState<PaletteId>(
    "asciifier",
  );
  const [borderStyle, setBorderStyle] = useState<BorderStyleId>("none");
  const [customTdf, setCustomTdf] = useState<ParsedTdfFont | null>(null);
  const [replayTick, setReplayTick] = useState(0);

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
    setReplayTick((t) => t + 1);

    if (!isFontLoaded(nextFont.id)) {
      setIsLoadingActiveFont(true);
      await ensureFontLoaded(nextFont.id);
      setIsLoadingActiveFont(false);
      setLoadedVersion((v) => v + 1);
    }
    sounds.success();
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
      } else if (e.key.toLowerCase() === "c") {
        e.preventDefault();
        sounds.click();
        setSelectedPalette((prev) => {
          const idx = ANSI_PALETTES.findIndex((p) => p.id === prev);
          return ANSI_PALETTES[(idx + 1) % ANSI_PALETTES.length].id;
        });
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
      maxCols: 84,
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
      `${activeFontMeta.name} · ${activePaletteMeta.shortName.toLowerCase()}`,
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

  const activeFxLabel = FX_CYCLE.find((i) => i.id === fx)?.label ?? "hexglow";

  return (
    <div class="flex-1 min-h-0 flex flex-col relative">
      <input
        ref={tdfInputRef}
        type="file"
        accept=".tdf,.TDF"
        class="hidden"
        onChange={handleTdfUpload}
      />

      {/* Row 1: Bare Terminal Input Prompt (Zero Nested Rounded Boxes) */}
      <div
        class="shrink-0 border-b px-3 sm:px-5 py-1.5 flex items-center gap-2 font-mono"
        style="border-color: var(--crt-border-subtle); background: rgba(255, 255, 255, 0.015);"
      >
        <span
          class="font-black text-sm shrink-0"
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
          placeholder="type banner text..."
          maxLength={30}
          aria-label="Banner text"
          class="tui-bare-input flex-1 min-w-0 bg-transparent font-mono font-black text-sm sm:text-base tracking-wide focus:outline-none placeholder:opacity-40"
          style="color: var(--crt-ink, #FFF7EE);"
        />
        <span
          class="text-[10px] font-bold opacity-45 shrink-0 tabular-nums"
          style="color: var(--crt-ink-muted);"
        >
          {inputText.length}/30
        </span>
      </div>

      {/* Row 2: Compact Single-Line Font Selector & Actions */}
      <div
        class="shrink-0 border-b px-3 sm:px-5 py-1 flex flex-wrap items-center justify-between gap-x-2 gap-y-1 font-mono text-[11px]"
        style="border-color: rgba(255, 255, 255, 0.07);"
      >
        <div class="flex items-center gap-0.5 min-w-0">
          <button
            type="button"
            onClick={() => {
              sounds.click();
              stepFont(-1);
            }}
            onMouseEnter={() => sounds.hover()}
            class="tui-cmd px-1 min-h-[28px] inline-flex items-center font-bold opacity-75 hover:opacity-100"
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
              setShowTestAll(false);
              setShowFontDrawer((v) => !v);
            }}
            onMouseEnter={() => sounds.hover()}
            class="tui-cmd inline-flex items-center gap-1.5 px-1.5 py-1 min-h-[28px] rounded-[2px] border-b transition-colors min-w-0"
            style={showFontDrawer
              ? "background: var(--crt-accent); color: #0A0B0F; border-color: var(--crt-accent);"
              : "color: var(--crt-ink); border-color: var(--crt-border-subtle);"}
            title="Browse all 42 fonts"
          >
            <span class="opacity-65 hidden sm:inline">font:</span>
            <span class="font-bold truncate max-w-[120px] sm:max-w-[160px]">
              {activeFontMeta.name}
            </span>
            <span
              class="text-[9px] font-black opacity-70 shrink-0"
              style={showFontDrawer
                ? "color: #0A0B0F;"
                : "color: var(--crt-accent);"}
            >
              [{activeFontMeta.badge}]
            </span>
            <span class="text-[9px] opacity-65 shrink-0">
              {showFontDrawer ? "▴" : "▾"}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              sounds.click();
              stepFont(1);
            }}
            onMouseEnter={() => sounds.hover()}
            class="tui-cmd px-1 min-h-[28px] inline-flex items-center font-bold opacity-75 hover:opacity-100"
            style="color: var(--crt-secondary);"
            aria-label="Next font"
            title="Next font (→)"
          >
            ▶
          </button>

          {selectedFont !== "custom-tdf" && (
            <button
              type="button"
              onClick={() => toggleFavorite(selectedFont)}
              onMouseEnter={() => sounds.hover()}
              aria-label={isCurrentFav ? "Unstar font" : "Star font"}
              title={isCurrentFav ? "Remove star" : "Star font"}
              class="tui-cmd px-1.5 min-h-[28px] inline-flex items-center text-xs"
              style={isCurrentFav
                ? "color: var(--crt-secondary);"
                : "color: var(--crt-ink-muted); opacity: 0.5;"}
            >
              {isCurrentFav ? "★" : "☆"}
            </button>
          )}
        </div>

        <div class="flex items-center gap-1 shrink-0">
          <TuiButton
            size="xs"
            tone="secondary"
            onClick={handleShuffle}
            title="Random font + palette (R)"
          >
            shuffle
          </TuiButton>
          <TuiDivider />
          <TuiButton
            size="xs"
            active={showTestAll}
            onClick={() => {
              setShowFontDrawer(false);
              setShowTestAll((v) => !v);
            }}
            title="Compare phrase across all 42 fonts (W)"
          >
            {showTestAll ? "stage" : `wall:${CURATED_FONTS.length}`}
          </TuiButton>
        </div>
      </div>

      {/* Collapsible In-Terminal Font Browser Drawer */}
      {showFontDrawer && !showTestAll && (
        <div
          class="shrink-0 border-b px-3 sm:px-5 py-2 space-y-2 max-h-[46%] overflow-y-auto custom-scrollbar font-mono"
          style="border-color: var(--crt-accent); background: rgba(12, 12, 18, 0.98);"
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
                ★ {favorites.length}
              </TuiButton>
            </div>

            <div class="flex items-center gap-2">
              <div
                class="flex items-center gap-1 border-b px-1 py-0.5"
                style="border-color: var(--crt-border-subtle);"
              >
                <span class="text-[10px] opacity-55" aria-hidden="true">/</span>
                <input
                  type="search"
                  value={fontFilter}
                  onInput={(e) =>
                    setFontFilter((e.target as HTMLInputElement).value)}
                  placeholder="filter fonts..."
                  aria-label="Filter fonts"
                  class="tui-bare-input bg-transparent font-mono text-[11px] w-28 sm:w-36 focus:outline-none placeholder:opacity-45"
                  style="color: var(--crt-ink);"
                />
              </div>

              <TuiButton
                size="xs"
                tone="cyan"
                onClick={() => tdfInputRef.current?.click()}
                title="Load a classic TheDraw .TDF ANSI font"
              >
                +.tdf
              </TuiButton>
            </div>
          </div>

          <div class="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-0.5">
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
                  class="tui-cmd px-2 py-1.5 rounded-[2px] font-mono text-[11px] font-bold text-left flex items-center justify-between gap-1 transition-colors"
                  style={isSel
                    ? "background: var(--crt-accent); color: #0A0B0F;"
                    : "background: transparent; color: var(--crt-ink);"}
                >
                  <span class="truncate">
                    {isSel ? "▸ " : isFav ? "★ " : "  "}
                    {f.name}
                  </span>
                  <span class="text-[9px] opacity-55 shrink-0">{f.badge}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Main CRT Viewport: Focused Banner OR Live 42-Font Wall */}
      {!showTestAll
        ? (
          <div class="flex-1 min-h-0 relative flex overflow-hidden">
            {/* Whisper-quiet top-right shader + zoom text controls (no boxes) */}
            <div
              class="absolute top-1.5 right-3 z-20 inline-flex items-center gap-1 font-mono text-[10px] sm:text-[11px] px-1 rounded-[2px]"
              style="background: rgba(10, 11, 15, 0.78);"
            >
              {tteEffect !== "off" && (
                <>
                  <TuiButton
                    size="xs"
                    tone="cyan"
                    onClick={() => {
                      sounds.click();
                      setReplayTick((t) => t + 1);
                    }}
                    title="Replay TTE reveal"
                    ariaLabel="Replay TTE reveal"
                  >
                    ↻
                  </TuiButton>
                  <TuiDivider />
                </>
              )}
              <TuiButton
                size="xs"
                tone="accent"
                onClick={cycleFx}
                title="Cycle banner phosphor shader"
              >
                fx:{activeFxLabel}
              </TuiButton>
              <TuiDivider />
              <TuiButton
                size="xs"
                onClick={() => setZoom((z) => Math.max(50, z - 15))}
                title="Zoom out"
                ariaLabel="Zoom out"
              >
                −
              </TuiButton>
              <span
                class="text-[10px] font-bold opacity-55 tabular-nums"
                style="color: var(--crt-ink-muted);"
              >
                {zoom}%
              </span>
              <TuiButton
                size="xs"
                onClick={() => setZoom((z) => Math.min(200, z + 15))}
                title="Zoom in"
                ariaLabel="Zoom in"
              >
                +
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
                <TuiFitArt
                  plain={activeGrid.plain}
                  html={activeHtml}
                  grid={activeGrid}
                  zoom={zoom}
                  fitHeight
                  maxScale={1.55}
                  baseFontPx={15}
                  lineHeight={1.18}
                  padTop={34}
                  padBottom={14}
                  padX={16}
                  preStyle={`color: #2BFF88; ${getBannerFxStyle(fx)}`}
                  title={`${activeFontMeta.name} Banner`}
                  tteEffect={tteEffect}
                  tteTrigger={`${selectedFont}:${selectedPalette}:${borderStyle}:${loadedVersion}:${replayTick}`}
                  tteDurationMs={340}
                />
              )
              : (
                <p
                  class="m-auto font-mono text-xs sm:text-sm opacity-60 text-center px-4"
                  style="color: var(--crt-ink-muted);"
                >
                  type a phrase above to fire the figlet + ansi engine.
                </p>
              )}
          </div>
        )
        : (
          <div class="flex-1 min-h-0 overflow-y-auto custom-scrollbar p-3 sm:p-4 space-y-2.5">
            {/* Wall Filter Bar */}
            <div class="flex flex-wrap items-center justify-between gap-2 font-mono">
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
                  ★ {favorites.length}
                </TuiButton>
              </div>
              <span
                class="text-[10px] font-bold opacity-60"
                style="color: var(--crt-ink-muted);"
              >
                {loadedCount}/{CURATED_FONTS.length} loaded
              </span>
            </div>

            {drawerFonts.length === 0
              ? (
                <div
                  class="p-6 text-center font-mono text-xs opacity-65 border rounded-[2px]"
                  style="border-color: var(--crt-border-subtle); color: var(--crt-ink-muted);"
                >
                  no fonts match this filter.
                </div>
              )
              : (
                <div class="space-y-2.5">
                  {drawerFonts.map((font) => {
                    const previewText = inputText.trim() || "ASCIIFIER";
                    const grid = renderFontSync(font.id, previewText, {
                      palette: selectedPalette,
                      border: borderStyle,
                      maxCols: 84,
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
                        class="rounded-[2px] border overflow-visible transition-colors"
                        style={`background: rgba(14, 14, 20, 0.72); border-color: ${
                          isSel
                            ? "var(--crt-accent)"
                            : "var(--crt-border-subtle)"
                        };`}
                      >
                        <div
                          class="px-2.5 py-1.5 border-b flex flex-wrap items-center justify-between gap-2 font-mono text-[11px]"
                          style="border-color: var(--crt-border-subtle); background: rgba(255, 255, 255, 0.02);"
                        >
                          <div class="flex items-center gap-1.5">
                            <span
                              class="font-bold"
                              style="color: var(--crt-ink);"
                            >
                              {isSel ? "▸ " : ""}
                              {font.name}
                            </span>
                            <span
                              class="text-[9px] font-black uppercase opacity-75"
                              style="color: var(--crt-accent);"
                            >
                              [{font.badge}]
                            </span>
                          </div>

                          <div class="flex items-center gap-1">
                            <TuiButton
                              size="xs"
                              tone="cyan"
                              onClick={() => {
                                setSelectedFont(font.id);
                                setShowTestAll(false);
                              }}
                            >
                              use
                            </TuiButton>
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
                                png
                              </TuiButton>
                            )}
                            <TuiButton
                              size="xs"
                              tone="secondary"
                              onClick={() => toggleFavorite(font.id)}
                              ariaLabel={`Favorite ${font.name}`}
                            >
                              {isFav ? "★" : "☆"}
                            </TuiButton>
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
                          </div>
                        </div>

                        <div class="overflow-hidden">
                          {grid
                            ? (
                              <TuiFitArt
                                plain={grid.plain}
                                html={html}
                                grid={grid}
                                fitHeight={false}
                                maxScale={1}
                                baseFontPx={12}
                                lineHeight={1.16}
                                padTop={10}
                                padBottom={10}
                                padX={12}
                                preStyle={`color: #2BFF88; ${
                                  getBannerFxStyle(fx)
                                }`}
                                title={font.name}
                              />
                            )
                            : (
                              <div
                                class="font-mono text-xs opacity-55 p-3"
                                style="color: var(--crt-ink-muted);"
                              >
                                loading font...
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

      {/* Bottom Compressed Single-Line Terminal Bar (Safe-wraps only on <=340px) */}
      <div
        class="shrink-0 border-t px-2.5 sm:px-5 py-1.5 flex flex-wrap items-center justify-between gap-x-1.5 gap-y-1 sm:gap-2"
        style="border-color: var(--crt-border-subtle); background: rgba(10, 11, 15, 0.94);"
      >
        {/* Left: Terminal Choice Pickers for Color & Box */}
        <div class="flex items-center gap-1.5 sm:gap-2.5 min-w-0">
          <TuiSelect
            label="color"
            value={selectedPalette}
            options={PALETTE_SELECT_OPTIONS}
            onChange={setSelectedPalette}
            openUp
            hideLabelOnMobile
            menuTitle="ANSI PALETTE"
            title="Choose ANSI color palette (C to cycle)"
          />

          <TuiSelect
            label="box"
            value={borderStyle}
            options={BORDER_SELECT_OPTIONS}
            onChange={setBorderStyle}
            openUp
            menuTitle="ASCII FRAME"
            title="Choose ASCII border frame"
          />
        </div>

        {/* Right: Export */}
        {activeGrid && (
          <div class="flex items-center gap-0.5 sm:gap-1 shrink-0 ml-auto">
            <TuiButton
              size="xs"
              onClick={() =>
                downloadText(activeGrid.plain, activeHtml, safeFilename)}
            >
              txt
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
              png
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
          </div>
        )}
      </div>
    </div>
  );
}
