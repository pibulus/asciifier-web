// ===================================================================
// IMAGE STAGE VIEW - In-Panel Photo / Sample -> ASCII CRT Display
// ===================================================================
// Renders directly inside the unified obsidian CRT panel with
// auto-fit sizing, ASCII block sliders, ANSI palette recoloring,
// keyboard shortcuts, HUD toggle, and 6-format export menu.
// deno-lint-ignore-file react-no-danger -- HTML spans are escaped locally by ansi-engine.

import { useEffect, useMemo, useRef, useState } from "preact/hooks";
import {
  buildDemoSampleCanvas,
  DEMO_SAMPLES,
  type DemoSampleId,
  type ImageColorMode,
  ImageProcessor,
} from "../utils/image-processor.ts";
import { type CharacterStyle } from "../utils/character-sets.ts";
import { type AnsiArtGrid, gridToHtml } from "../utils/ansi-engine.ts";
import { downloadPNG, downloadText } from "../utils/exportUtils.ts";
import { sounds } from "../utils/sounds.ts";
import { analytics } from "../utils/analytics.ts";
import { easterEggs } from "../utils/easter-eggs.ts";
import { showToast } from "./Toast.tsx";
import { CopyMenu } from "./CopyMenu.tsx";
import { TuiAsciiSlider, TuiButton } from "./TuiPrimitives.tsx";

const STYLE_LIST: { id: CharacterStyle; label: string }[] = [
  { id: "classic", label: "CLASSIC" },
  { id: "blocks", label: "BLOCKS" },
  { id: "shades", label: "SHADES" },
  { id: "retro", label: "RETRO" },
  { id: "dots", label: "DOTS" },
  { id: "geometric", label: "GEO" },
  { id: "minimal", label: "MIN" },
  { id: "hearts", label: "HEARTS" },
];

const COLOR_MODES: { id: ImageColorMode; label: string }[] = [
  { id: "asciifier", label: "SUNSET" },
  { id: "color", label: "PHOTO" },
  { id: "softstack-neon", label: "NEON" },
  { id: "cyber", label: "CYBER" },
  { id: "amber", label: "AMBER" },
  { id: "toxic", label: "PHOSPHOR" },
  { id: "rainbow", label: "RAINBOW" },
  { id: "none", label: "MONO" },
];

const QUICK_PRESETS: {
  label: string;
  style: CharacterStyle;
  colorMode: ImageColorMode;
  cols: number;
  invert: boolean;
  enhance: boolean;
}[] = [
  {
    label: "SUNSET",
    style: "classic",
    colorMode: "asciifier",
    cols: 88,
    invert: false,
    enhance: true,
  },
  {
    label: "PHOTO",
    style: "classic",
    colorMode: "color",
    cols: 96,
    invert: false,
    enhance: true,
  },
  {
    label: "BLOCKS",
    style: "blocks",
    colorMode: "softstack-neon",
    cols: 78,
    invert: false,
    enhance: true,
  },
  {
    label: "DETAIL",
    style: "retro",
    colorMode: "none",
    cols: 120,
    invert: false,
    enhance: false,
  },
];

interface ImageStageViewProps {
  file: File | null;
  sampleId: DemoSampleId | null;
  isFullscreen: boolean;
  blocked?: boolean;
  onPickFile: () => void;
  onLoadSample: (id: DemoSampleId) => void;
  onOpenMirror: () => void;
  onClear: () => void;
  onTelemetry?: (text: string) => void;
}

export function ImageStageView({
  file,
  sampleId,
  isFullscreen,
  blocked = false,
  onPickFile,
  onLoadSample,
  onOpenMirror,
  onClear,
  onTelemetry,
}: ImageStageViewProps) {
  const processorRef = useRef<ImageProcessor | null>(null);
  const loadedImageRef = useRef<HTMLImageElement | HTMLCanvasElement | null>(
    null,
  );
  const viewportRef = useRef<HTMLDivElement>(null);

  const [style, setStyle] = useState<CharacterStyle>("classic");
  const [colorMode, setColorMode] = useState<ImageColorMode>("asciifier");
  const [cols, setCols] = useState(88);
  const [invert, setInvert] = useState(false);
  const [enhance, setEnhance] = useState(true);
  const [fitMode, setFitMode] = useState(true);
  const [manualZoom, setManualZoom] = useState(100);
  const [showHud, setShowHud] = useState(true);
  const [isProcessing, setIsProcessing] = useState(false);
  const [grid, setGrid] = useState<AnsiArtGrid | null>(null);
  const [viewportBox, setViewportBox] = useState({ w: 800, h: 420 });
  const [sourceLabel, setSourceLabel] = useState("image");

  if (!processorRef.current && typeof document !== "undefined") {
    processorRef.current = new ImageProcessor();
  }

  // Track viewport size for crisp edge-to-edge auto-fit font sizing
  useEffect(() => {
    const el = viewportRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const update = () => {
      setViewportBox({
        w: Math.max(240, el.clientWidth - 20),
        h: Math.max(160, el.clientHeight - 20),
      });
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [showHud, isFullscreen]);

  const renderCurrentSource = () => {
    const source = loadedImageRef.current;
    const proc = processorRef.current;
    if (!source || !proc) return;

    const nextGrid = proc.processToGrid(source, {
      width: cols,
      style,
      colorMode,
      invert,
      enhance,
    });
    setGrid(nextGrid);
    onTelemetry?.(
      `${nextGrid.width}×${nextGrid.height} · ${style.toUpperCase()} · ${colorMode.toUpperCase()}`,
    );
  };

  // Load dropped/selected File or synthetic Demo Sample
  useEffect(() => {
    let cancelled = false;

    const run = async () => {
      if (!processorRef.current) return;
      setIsProcessing(true);

      try {
        if (file) {
          const img = await processorRef.current.loadImage(file);
          if (cancelled) return;
          loadedImageRef.current = img;
          setSourceLabel(file.name.replace(/\.[^.]+$/, "") || "image-ascii");
          renderCurrentSource();
          sounds.success();
          easterEggs.maybeShowVibe(0.18);
          analytics.trackImageConverted(file.size, true);
        } else if (sampleId) {
          const canvas = buildDemoSampleCanvas(sampleId);
          if (cancelled || !canvas) return;
          loadedImageRef.current = canvas;
          setSourceLabel(`sample-${sampleId}`);
          renderCurrentSource();
          sounds.success();
        }
      } catch (err) {
        if (cancelled) return;
        console.error("Image render failed:", err);
        showToast("Could not decode image file.", "error");
        sounds.error();
      } finally {
        if (!cancelled) setIsProcessing(false);
      }
    };

    run();
    return () => {
      cancelled = true;
    };
  }, [file, sampleId]);

  // Re-render synchronously when knobs change (instant, zero network lag)
  useEffect(() => {
    if (!loadedImageRef.current) return;
    renderCurrentSource();
  }, [style, colorMode, cols, invert, enhance]);

  // Mode-local keyboard controls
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

      if (e.key === "[") {
        e.preventDefault();
        setCols((c) => {
          const next = Math.max(24, c - 8);
          sounds.slide(next);
          return next;
        });
      } else if (e.key === "]") {
        e.preventDefault();
        setCols((c) => {
          const next = Math.min(180, c + 8);
          sounds.slide(next);
          return next;
        });
      } else if (e.key.toLowerCase() === "i") {
        e.preventDefault();
        sounds.toggle();
        setInvert((v) => !v);
      } else if (e.key.toLowerCase() === "b") {
        e.preventDefault();
        sounds.toggle();
        setEnhance((v) => !v);
      } else if (e.key.toLowerCase() === "h") {
        e.preventDefault();
        sounds.toggle();
        setShowHud((v) => !v);
      } else if (e.key.toLowerCase() === "r") {
        e.preventDefault();
        const nextSample = DEMO_SAMPLES[
          Math.floor(Math.random() * DEMO_SAMPLES.length)
        ];
        if (!file && nextSample) {
          sounds.click();
          onLoadSample(nextSample.id);
        } else {
          const nextStyle = STYLE_LIST[
            Math.floor(Math.random() * STYLE_LIST.length)
          ];
          const nextColor = COLOR_MODES[
            Math.floor(Math.random() * COLOR_MODES.length)
          ];
          sounds.click();
          setStyle(nextStyle.id);
          setColorMode(nextColor.id);
        }
      }
    };

    globalThis.addEventListener("keydown", onKey);
    return () => globalThis.removeEventListener("keydown", onKey);
  }, [blocked, file, onLoadSample]);

  const htmlOutput = useMemo(
    () => (grid && grid.hasNativeColor ? gridToHtml(grid) : ""),
    [grid],
  );

  // Calculate crisp auto-fit font size so the full art fills the CRT display
  const computedFontPx = useMemo(() => {
    if (!grid || grid.width <= 0 || grid.height <= 0) return 11;
    if (!fitMode) {
      return Math.max(5, Math.min(22, (manualZoom / 100) * 11));
    }
    const charAspect = 0.61;
    const lineHeight = 1.12;
    const byWidth = viewportBox.w / (grid.width * charAspect);
    const byHeight = viewportBox.h / (grid.height * lineHeight);
    return Math.max(4.5, Math.min(18, Math.min(byWidth, byHeight)));
  }, [grid, fitMode, manualZoom, viewportBox]);

  const cycleStyle = (delta: number) => {
    const idx = STYLE_LIST.findIndex((s) => s.id === style);
    const next =
      STYLE_LIST[(idx + delta + STYLE_LIST.length) % STYLE_LIST.length];
    setStyle(next.id);
  };

  const cycleColor = (delta: number) => {
    const idx = COLOR_MODES.findIndex((c) => c.id === colorMode);
    const next = COLOR_MODES[
      (idx + delta + COLOR_MODES.length) % COLOR_MODES.length
    ];
    setColorMode(next.id);
  };

  const safeFilename = sourceLabel
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "") || "image-ascii";

  return (
    <div class="flex-1 min-h-0 flex flex-col relative">
      {/* Main CRT Art Display Surface */}
      <div
        ref={viewportRef}
        class={`flex-1 min-h-0 relative overflow-auto custom-scrollbar flex ${
          fitMode ? "items-center justify-center" : "items-start justify-start"
        } p-2.5 sm:p-4`}
      >
        {/* Subtle top-left status & HUD toggle inside screen */}
        <div class="absolute top-2 left-2.5 right-2.5 z-20 flex items-center justify-between gap-2 pointer-events-none">
          <div
            class="pointer-events-auto inline-flex items-center gap-2 px-2 py-0.5 rounded border font-mono text-[10px] font-bold"
            style="background: rgba(10, 11, 15, 0.84); border-color: var(--crt-border-subtle); color: var(--crt-secondary, #FFB482);"
          >
            <span class="truncate max-w-[160px] sm:max-w-[260px]">
              {sourceLabel}
            </span>
            {grid && (
              <span class="opacity-70">
                {grid.width}×{grid.height}
              </span>
            )}
          </div>

          <div class="pointer-events-auto flex items-center gap-1">
            <TuiButton
              size="xs"
              active={fitMode}
              onClick={() => setFitMode((v) => !v)}
              title="Toggle auto-fit to CRT glass"
            >
              {fitMode ? "FIT" : `${manualZoom}%`}
            </TuiButton>
            {!fitMode && (
              <>
                <TuiButton
                  size="xs"
                  onClick={() => setManualZoom((z) => Math.max(40, z - 15))}
                  title="Zoom out"
                >
                  -
                </TuiButton>
                <TuiButton
                  size="xs"
                  onClick={() => setManualZoom((z) => Math.min(220, z + 15))}
                  title="Zoom in"
                >
                  +
                </TuiButton>
              </>
            )}
            <TuiButton
              size="xs"
              hotkey="H"
              active={!showHud}
              onClick={() => setShowHud((v) => !v)}
              title="Toggle bottom controls HUD (H)"
            >
              {showHud ? "HIDE HUD" : "HUD"}
            </TuiButton>
          </div>
        </div>

        {isProcessing && !grid
          ? (
            <div
              class="font-mono text-sm font-bold animate-pulse"
              style="color: var(--crt-accent, #FF6B9D);"
            >
              DECODING PIXELS ░▒▓█
            </div>
          )
          : grid && (
            htmlOutput
              ? (
                <pre
                  class="ascii-display font-mono font-bold select-text pt-6"
                  style={`font-size: ${computedFontPx}px; line-height: 1.12; color: var(--crt-ink, #FFF7EE); text-shadow: 0 0 6px var(--crt-accent-soft);`}
                  dangerouslySetInnerHTML={{ __html: htmlOutput }}
                />
              )
              : (
                <pre
                  class="ascii-display font-mono font-bold select-text pt-6"
                  style={`font-size: ${computedFontPx}px; line-height: 1.12; color: var(--crt-accent, #FF6B9D); text-shadow: 0 0 8px var(--crt-top-bar-glow);`}
                >
                  {grid.plain}
                </pre>
              )
          )}
      </div>

      {/* In-Panel Collapsible TUI Controls Console */}
      {showHud && (
        <div
          class="shrink-0 border-t px-2.5 sm:px-4 py-2 sm:py-2.5 space-y-2 transition-opacity"
          style="border-color: var(--crt-border-subtle); background: rgba(12, 12, 18, 0.92); backdrop-filter: blur(8px);"
        >
          {/* Row 1: Style + Color + Columns + Toggles */}
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div class="flex flex-wrap items-center gap-1.5 sm:gap-2">
              {/* Charset Cycler */}
              <div
                class="inline-flex items-center rounded-md border overflow-hidden font-mono text-[11px]"
                style="border-color: var(--crt-border-subtle); background: rgba(255,255,255,0.03);"
              >
                <button
                  type="button"
                  onClick={() => {
                    sounds.click();
                    cycleStyle(-1);
                  }}
                  class="px-1.5 py-1 hover:bg-white/10 font-bold"
                  style="color: var(--crt-secondary);"
                  aria-label="Previous character style"
                >
                  ◀
                </button>
                <span
                  class="px-2 py-1 font-black uppercase min-w-[78px] text-center"
                  style="color: var(--crt-ink);"
                >
                  {STYLE_LIST.find((s) => s.id === style)?.label}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    sounds.click();
                    cycleStyle(1);
                  }}
                  class="px-1.5 py-1 hover:bg-white/10 font-bold"
                  style="color: var(--crt-secondary);"
                  aria-label="Next character style"
                >
                  ▶
                </button>
              </div>

              {/* Color Mode Cycler */}
              <div
                class="inline-flex items-center rounded-md border overflow-hidden font-mono text-[11px]"
                style="border-color: var(--crt-border-subtle); background: rgba(255,255,255,0.03);"
              >
                <button
                  type="button"
                  onClick={() => {
                    sounds.click();
                    cycleColor(-1);
                  }}
                  class="px-1.5 py-1 hover:bg-white/10 font-bold"
                  style="color: var(--crt-cyan);"
                  aria-label="Previous color mode"
                >
                  ◀
                </button>
                <span
                  class="px-2 py-1 font-black uppercase min-w-[78px] text-center"
                  style="color: var(--crt-accent);"
                >
                  {COLOR_MODES.find((c) => c.id === colorMode)?.label}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    sounds.click();
                    cycleColor(1);
                  }}
                  class="px-1.5 py-1 hover:bg-white/10 font-bold"
                  style="color: var(--crt-cyan);"
                  aria-label="Next color mode"
                >
                  ▶
                </button>
              </div>

              <TuiAsciiSlider
                label="COLS"
                value={cols}
                min={24}
                max={180}
                step={4}
                blocks={10}
                onChange={setCols}
              />

              <TuiButton
                size="xs"
                led
                ledOn={invert}
                hotkey="I"
                onClick={() => setInvert((v) => !v)}
              >
                INVERT
              </TuiButton>

              <TuiButton
                size="xs"
                led
                ledOn={enhance}
                hotkey="B"
                onClick={() => setEnhance((v) => !v)}
              >
                BOOST
              </TuiButton>
            </div>
          </div>

          {/* Row 2: Quick Presets + File Actions + 6-Format Export */}
          <div class="flex flex-wrap items-center justify-between gap-2 pt-0.5">
            <div class="flex flex-wrap items-center gap-1.5">
              {QUICK_PRESETS.map((p) => (
                <TuiButton
                  key={p.label}
                  size="xs"
                  active={style === p.style && colorMode === p.colorMode &&
                    invert === p.invert}
                  onClick={() => {
                    setStyle(p.style);
                    setColorMode(p.colorMode);
                    setCols(p.cols);
                    setInvert(p.invert);
                    setEnhance(p.enhance);
                  }}
                >
                  {p.label}
                </TuiButton>
              ))}
              <span
                class="hidden sm:inline opacity-35 font-mono text-xs"
                aria-hidden="true"
              >
                │
              </span>
              <TuiButton size="xs" tone="secondary" onClick={onPickFile}>
                OPEN PIC
              </TuiButton>
              <TuiButton size="xs" tone="cyan" onClick={onOpenMirror}>
                MIRROR
              </TuiButton>
              <TuiButton size="xs" onClick={onClear}>
                HOME
              </TuiButton>
            </div>

            {grid && (
              <div class="flex flex-wrap items-center gap-1.5 ml-auto">
                <TuiButton
                  size="xs"
                  onClick={() =>
                    downloadText(grid.plain, htmlOutput, safeFilename)}
                  title="Download plain .txt"
                >
                  TXT
                </TuiButton>
                <TuiButton
                  size="xs"
                  onClick={() =>
                    downloadPNG(".ascii-display", safeFilename, grid, true)}
                  title="Download 2x CRT PNG"
                >
                  PNG
                </TuiButton>
                <CopyMenu
                  plainText={grid.plain}
                  htmlContent={htmlOutput || undefined}
                  grid={grid}
                  filename={safeFilename}
                  title={sourceLabel}
                  openUp
                  compact
                />
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
