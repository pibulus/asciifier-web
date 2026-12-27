// ===================================================================
// IMAGE STAGE VIEW - In-Panel Photo / Sample -> ASCII CRT Display
// ===================================================================
// Renders directly inside the unified obsidian CRT panel with
// auto-fit sizing, pure terminal choice pickers (style, color),
// inline ASCII block slider, keyboard shortcuts, and 6-format export.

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
import { TuiFitArt } from "./TuiFitArt.tsx";
import { type TteEffectId } from "../utils/tte-reveal.ts";
import {
  TuiAsciiSlider,
  TuiButton,
  TuiDivider,
  TuiSelect,
  type TuiSelectOption,
} from "./TuiPrimitives.tsx";

const STYLE_OPTIONS: TuiSelectOption<CharacterStyle>[] = [
  { value: "classic", label: "classic" },
  { value: "blocks", label: "blocks" },
  { value: "shades", label: "shades" },
  { value: "retro", label: "retro" },
  { value: "dots", label: "dots" },
  { value: "geometric", label: "geo" },
  { value: "minimal", label: "min" },
  { value: "hearts", label: "hearts" },
];

const COLOR_OPTIONS: TuiSelectOption<ImageColorMode>[] = [
  { value: "asciifier", label: "sunset", ansiColors: ["#FFB482", "#FF6B9D"] },
  { value: "color", label: "photo", ansiColors: ["#FFE45E", "#6EE7F9"] },
  {
    value: "softstack-neon",
    label: "neon",
    ansiColors: ["#FF4FA3", "#38F2FF"],
  },
  { value: "cyber", label: "cyber", ansiColors: ["#66FFFF", "#D946EF"] },
  { value: "amber", label: "amber", ansiColors: ["#FFE27A", "#E67E00"] },
  { value: "toxic", label: "phosphor", ansiColors: ["#E4FF45", "#00E676"] },
  { value: "rainbow", label: "rainbow", ansiColors: ["#FF6B9D", "#2BFF88"] },
  { value: "none", label: "mono", ansiColors: ["#FFF7EE", "#A99FB4"] },
];

interface ImageStageViewProps {
  file: File | null;
  sampleId: DemoSampleId | null;
  isFullscreen: boolean;
  tteEffect?: TteEffectId;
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
  tteEffect = "off",
  blocked = false,
  onPickFile,
  onLoadSample,
  onClear,
  onTelemetry,
}: ImageStageViewProps) {
  const processorRef = useRef<ImageProcessor | null>(null);
  const loadedImageRef = useRef<HTMLImageElement | HTMLCanvasElement | null>(
    null,
  );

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
  const [sourceLabel, setSourceLabel] = useState("image");
  const [replayTick, setReplayTick] = useState(0);

  if (!processorRef.current && typeof document !== "undefined") {
    processorRef.current = new ImageProcessor();
  }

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
      `${nextGrid.width}×${nextGrid.height} · ${style} · ${colorMode}`,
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
      } else if (e.key.toLowerCase() === "c") {
        e.preventDefault();
        sounds.click();
        setColorMode((prev) => {
          const idx = COLOR_OPTIONS.findIndex((c) => c.value === prev);
          return COLOR_OPTIONS[(idx + 1) % COLOR_OPTIONS.length].value;
        });
      } else if (e.key.toLowerCase() === "s") {
        e.preventDefault();
        sounds.click();
        setStyle((prev) => {
          const idx = STYLE_OPTIONS.findIndex((s) => s.value === prev);
          return STYLE_OPTIONS[(idx + 1) % STYLE_OPTIONS.length].value;
        });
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
          const nextStyle = STYLE_OPTIONS[
            Math.floor(Math.random() * STYLE_OPTIONS.length)
          ];
          const nextColor = COLOR_OPTIONS[
            Math.floor(Math.random() * COLOR_OPTIONS.length)
          ];
          sounds.click();
          setStyle(nextStyle.value);
          setColorMode(nextColor.value);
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

  const safeFilename = sourceLabel
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "") || "image-ascii";

  return (
    <div class="flex-1 min-h-0 flex flex-col relative">
      {/* Main CRT Art Display Surface */}
      <div class="flex-1 min-h-0 relative flex overflow-hidden">
        {/* Whisper-quiet bare terminal top status line */}
        <div class="absolute top-1.5 left-3 right-3 z-20 flex items-center justify-between gap-2 font-mono text-[10px] sm:text-[11px] pointer-events-none">
          <div
            class="pointer-events-auto inline-flex items-center gap-1.5 px-1.5 py-0.5 rounded-[2px] min-w-0"
            style="background: rgba(10, 11, 15, 0.78); color: var(--crt-secondary, #FFB482);"
          >
            <span class="truncate max-w-[140px] sm:max-w-[240px] font-bold">
              {sourceLabel}
            </span>
            {grid && (
              <span class="opacity-60">
                {grid.width}×{grid.height}
              </span>
            )}
          </div>

          <div
            class="pointer-events-auto inline-flex items-center gap-0.5 sm:gap-1 px-1 rounded-[2px]"
            style="background: rgba(10, 11, 15, 0.78);"
          >
            <TuiButton
              size="xs"
              tone="secondary"
              onClick={onPickFile}
              title="Open image file"
            >
              open
            </TuiButton>
            <TuiButton
              size="xs"
              onClick={onClear}
              title="Return to splash"
            >
              home
            </TuiButton>
            <TuiDivider />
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
              tone={fitMode ? "cyan" : "ghost"}
              onClick={() => setFitMode((v) => !v)}
              title="Toggle auto-fit to CRT glass"
            >
              {fitMode ? "fit" : `${manualZoom}%`}
            </TuiButton>
            {!fitMode && (
              <>
                <TuiButton
                  size="xs"
                  onClick={() => setManualZoom((z) => Math.max(40, z - 15))}
                  title="Zoom out"
                >
                  −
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
              tone={!showHud ? "accent" : "ghost"}
              onClick={() => setShowHud((v) => !v)}
              title="Toggle bottom controls HUD (H)"
            >
              {showHud ? "hide" : "hud"}
            </TuiButton>
          </div>
        </div>

        {isProcessing && !grid
          ? (
            <div
              class="m-auto font-mono text-sm font-bold animate-pulse"
              style="color: var(--crt-accent, #FF6B9D);"
            >
              DECODING PIXELS ░▒▓█
            </div>
          )
          : grid && (
            <TuiFitArt
              plain={grid.plain}
              html={htmlOutput || undefined}
              grid={grid}
              zoom={fitMode ? 100 : manualZoom}
              fitHeight
              maxScale={1.55}
              baseFontPx={12}
              lineHeight={1.12}
              padTop={32}
              padBottom={10}
              padX={12}
              preStyle={htmlOutput
                ? "color: var(--crt-ink, #FFF7EE); text-shadow: 0 0 6px var(--crt-accent-soft);"
                : "color: var(--crt-accent, #FF6B9D); text-shadow: 0 0 8px var(--crt-top-bar-glow);"}
              title={sourceLabel}
              tteEffect={tteEffect}
              tteTrigger={`${sourceLabel}:${style}:${colorMode}:${replayTick}`}
            />
          )}
      </div>

      {/* Tight 2-Row Pure-Terminal Control Bar */}
      {showHud && (
        <div
          class="shrink-0 border-t px-2.5 sm:px-4 py-1.5 space-y-1"
          style="border-color: var(--crt-border-subtle); background: rgba(10, 11, 15, 0.94);"
        >
          {/* Row 1: Style + Color + Flags */}
          <div class="flex flex-wrap items-center justify-between gap-x-1.5 gap-y-1">
            <div class="flex flex-wrap items-center gap-1.5 sm:gap-2 min-w-0">
              <TuiSelect
                label="style"
                value={style}
                options={STYLE_OPTIONS}
                onChange={setStyle}
                openUp
                hideLabelOnMobile
                menuTitle="CHARSET"
              />

              <TuiSelect
                label="color"
                value={colorMode}
                options={COLOR_OPTIONS}
                onChange={setColorMode}
                openUp
                hideLabelOnMobile
                menuTitle="PALETTE"
              />
            </div>

            <div class="inline-flex items-center gap-0.5 sm:gap-1 shrink-0">
              <TuiButton
                size="xs"
                led
                ledOn={invert}
                onClick={() => setInvert((v) => !v)}
                title="Invert luminance (I)"
              >
                inv
              </TuiButton>
              <TuiButton
                size="xs"
                led
                ledOn={enhance}
                onClick={() => setEnhance((v) => !v)}
                title="Boost contrast (B)"
              >
                boost
              </TuiButton>
            </div>
          </div>

          {/* Row 2: Density Slider + Export Flush On One Line */}
          <div
            class="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 pt-1 border-t"
            style="border-color: rgba(255, 255, 255, 0.06);"
          >
            <TuiAsciiSlider
              label="cols"
              value={cols}
              min={24}
              max={180}
              step={4}
              blocks={5}
              onChange={setCols}
            />

            {grid && (
              <div class="flex items-center gap-0.5 sm:gap-1 shrink-0 ml-auto">
                <TuiButton
                  size="xs"
                  onClick={() =>
                    downloadText(grid.plain, htmlOutput, safeFilename)}
                  title="Download plain .txt"
                >
                  txt
                </TuiButton>
                <TuiButton
                  size="xs"
                  onClick={() =>
                    downloadPNG(".ascii-display", safeFilename, grid, true)}
                  title="Download 2x CRT PNG"
                >
                  png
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
