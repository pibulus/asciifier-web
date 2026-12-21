// ===================================================================
// SCRYING MIRROR VIEW - Full-Panel Live ASCII Webcam + Synth Signal
// ===================================================================
// Transforms the entire CRT panel into a live, edge-to-edge ASCII
// camera mirror (or procedural animated Synth Signal), with Spacebar
// freeze-frame, sleek docked terminal HUD, and 6-format export.

import { useEffect, useMemo, useRef, useState } from "preact/hooks";
import {
  type ImageColorMode,
  ImageProcessor,
  renderSynthScryGrid,
} from "../utils/image-processor.ts";
import { type CharacterStyle } from "../utils/character-sets.ts";
import { type AnsiArtGrid, gridToHtml } from "../utils/ansi-engine.ts";
import {
  detectCameraEnvironment,
  formatCameraError,
  getCameraPreflightError,
  requestCameraStream,
  waitForVideoReady,
} from "../utils/camera.ts";
import { downloadPNG, downloadText } from "../utils/exportUtils.ts";
import { sounds } from "../utils/sounds.ts";
import { showToast } from "./Toast.tsx";
import { CopyMenu } from "./CopyMenu.tsx";
import { TuiFitArt } from "./TuiFitArt.tsx";
import {
  TuiAsciiSlider,
  TuiButton,
  TuiDivider,
  TuiSelect,
  type TuiSelectOption,
} from "./TuiPrimitives.tsx";

const MIRROR_STYLE_OPTIONS: TuiSelectOption<CharacterStyle>[] = [
  { value: "blocks", label: "blocks" },
  { value: "classic", label: "classic" },
  { value: "shades", label: "shades" },
  { value: "retro", label: "retro" },
  { value: "dots", label: "dots" },
  { value: "geometric", label: "geo" },
  { value: "minimal", label: "min" },
  { value: "hearts", label: "hearts" },
];

const MIRROR_COLOR_OPTIONS: TuiSelectOption<ImageColorMode>[] = [
  { value: "asciifier", label: "sunset", ansiColors: ["#FFB482", "#FF6B9D"] },
  { value: "color", label: "photo", ansiColors: ["#FFE45E", "#6EE7F9"] },
  {
    value: "softstack-neon",
    label: "neon",
    ansiColors: ["#FF4FA3", "#38F2FF"],
  },
  { value: "cyber", label: "cyber", ansiColors: ["#66FFFF", "#D946EF"] },
  { value: "toxic", label: "phosphor", ansiColors: ["#E4FF45", "#00E676"] },
  { value: "amber", label: "amber", ansiColors: ["#FFE27A", "#E67E00"] },
  { value: "rainbow", label: "rainbow", ansiColors: ["#FF6B9D", "#2BFF88"] },
  { value: "none", label: "mono", ansiColors: ["#FFF7EE", "#A99FB4"] },
];

interface ScryingMirrorViewProps {
  isFullscreen: boolean;
  blocked?: boolean;
  onToggleFullscreen: () => void;
  onExit: () => void;
  onTelemetry?: (text: string) => void;
}

type FeedSource = "connecting" | "camera" | "synth" | "error";

export function ScryingMirrorView({
  isFullscreen,
  blocked = false,
  onExit,
  onTelemetry,
}: ScryingMirrorViewProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastFrameAtRef = useRef<number>(0);
  const mountedRef = useRef(true);
  const requestIdRef = useRef(0);
  const readyAbortRef = useRef<AbortController | null>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const processorRef = useRef<ImageProcessor | null>(null);

  if (!processorRef.current && typeof document !== "undefined") {
    processorRef.current = new ImageProcessor();
  }

  const [source, setSource] = useState<FeedSource>("connecting");
  const [errorMsg, setErrorMsg] = useState<string>("");
  const [style, setStyle] = useState<CharacterStyle>("blocks");
  const [colorMode, setColorMode] = useState<ImageColorMode>("asciifier");
  const [cols, setCols] = useState(96);
  const [mirrorFlip, setMirrorFlip] = useState(true);
  const [invert, setInvert] = useState(false);
  const [isFrozen, setIsFrozen] = useState(false);
  const [flashSnap, setFlashSnap] = useState(false);
  const [showHud, setShowHud] = useState(true);
  const [grid, setGrid] = useState<AnsiArtGrid | null>(null);
  const [viewportBox, setViewportBox] = useState({ w: 860, h: 480 });

  // Refs for live animation loop so changing settings never restarts camera stream
  const settingsRef = useRef({
    style,
    colorMode,
    cols,
    mirrorFlip,
    invert,
    isFrozen,
    source,
    viewportBox,
  });
  settingsRef.current = {
    style,
    colorMode,
    cols,
    mirrorFlip,
    invert,
    isFrozen,
    source,
    viewportBox,
  };

  // Measure CRT viewport for exact edge-to-edge fill
  useEffect(() => {
    const el = viewportRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const update = () => {
      setViewportBox({
        w: Math.max(240, el.clientWidth - 16),
        h: Math.max(160, el.clientHeight - 16),
      });
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [isFullscreen, showHud]);

  const stopEverything = () => {
    requestIdRef.current++;
    if (readyAbortRef.current) {
      readyAbortRef.current.abort();
      readyAbortRef.current = null;
    }
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => {
        t.onended = null;
        t.stop();
      });
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.pause();
      videoRef.current.srcObject = null;
    }
    lastFrameAtRef.current = 0;
  };

  const startLoop = (activeSource: "camera" | "synth") => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }

    const tick = (now: number) => {
      if (!mountedRef.current) return;

      if (typeof document !== "undefined" && document.hidden) {
        rafRef.current = requestAnimationFrame(tick);
        return;
      }

      const cfg = settingsRef.current;
      if (!cfg.isFrozen && now - lastFrameAtRef.current >= 66) {
        lastFrameAtRef.current = now;

        if (activeSource === "camera") {
          const video = videoRef.current;
          const proc = processorRef.current;
          if (
            video && proc && streamRef.current &&
            video.readyState >= video.HAVE_CURRENT_DATA &&
            video.videoWidth > 0 && video.videoHeight > 0
          ) {
            const nextGrid = proc.processToGrid(video, {
              width: cfg.cols,
              style: cfg.style,
              colorMode: cfg.colorMode,
              invert: cfg.invert,
              mirror: cfg.mirrorFlip,
              enhance: true,
            });
            setGrid(nextGrid);
          }
        } else {
          const aspect = cfg.viewportBox.h / Math.max(1, cfg.viewportBox.w);
          const synthRows = Math.max(
            18,
            Math.min(72, Math.round(cfg.cols * aspect * 0.56)),
          );
          const nextGrid = renderSynthScryGrid(
            cfg.cols,
            synthRows,
            now * 0.001,
            cfg.style,
            cfg.colorMode,
            cfg.invert,
          );
          setGrid(nextGrid);
        }
      }

      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
  };

  const startCamera = async () => {
    stopEverything();
    const reqId = ++requestIdRef.current;
    setIsFrozen(false);
    setErrorMsg("");
    setSource("connecting");

    const env = detectCameraEnvironment();
    const preflightError = getCameraPreflightError(env);
    if (preflightError) {
      if (reqId !== requestIdRef.current || !mountedRef.current) return;
      setErrorMsg(preflightError);
      setSource("error");
      sounds.error();
      return;
    }

    let stream: MediaStream | null = null;
    try {
      stream = await requestCameraStream((constraints) =>
        navigator.mediaDevices.getUserMedia(constraints)
      );

      if (!mountedRef.current || reqId !== requestIdRef.current) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }

      const video = videoRef.current;
      if (!video) {
        stream.getTracks().forEach((t) => t.stop());
        throw new Error("Video element unavailable.");
      }

      streamRef.current = stream;
      const track = stream.getVideoTracks()[0];
      if (track) {
        track.onended = () => {
          if (
            !mountedRef.current || reqId !== requestIdRef.current ||
            streamRef.current !== stream
          ) {
            return;
          }
          stopEverything();
          setErrorMsg("Camera stream ended.");
          setSource("error");
          showToast("Camera stream ended.", "info");
        };
      }

      video.srcObject = stream;
      const readyController = new AbortController();
      readyAbortRef.current = readyController;
      await waitForVideoReady(video, 5000, readyController.signal);
      if (readyAbortRef.current === readyController) {
        readyAbortRef.current = null;
      }
      await video.play();

      if (
        !mountedRef.current || reqId !== requestIdRef.current ||
        streamRef.current !== stream
      ) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }

      setSource("camera");
      sounds.powerChime();
      startLoop("camera");
    } catch (err) {
      if (stream) {
        stream.getTracks().forEach((t) => t.stop());
      }
      if (!mountedRef.current || reqId !== requestIdRef.current) return;
      stopEverything();
      setErrorMsg(formatCameraError(err, env));
      setSource("error");
      sounds.error();
    }
  };

  const startSynthSignal = () => {
    stopEverything();
    setIsFrozen(false);
    setErrorMsg("");
    setSource("synth");
    sounds.powerChime();
    startLoop("synth");
  };

  // Boot camera automatically on entering Scrying Mirror mode
  useEffect(() => {
    mountedRef.current = true;
    startCamera();
    return () => {
      mountedRef.current = false;
      stopEverything();
    };
  }, []);

  // Telemetry update
  useEffect(() => {
    if (!grid) return;
    const tag = isFrozen
      ? "frozen"
      : source === "camera"
      ? "live"
      : source === "synth"
      ? "synth"
      : "standby";
    onTelemetry?.(`${tag} · ${grid.width}×${grid.height} · ${style}`);
  }, [grid?.width, grid?.height, source, isFrozen, style]);

  const toggleFreeze = () => {
    if (source !== "camera" && source !== "synth") return;
    setIsFrozen((prev) => {
      const next = !prev;
      if (next) {
        sounds.shutter();
        setFlashSnap(true);
        setTimeout(() => setFlashSnap(false), 180);
        showToast("Frame frozen — ready to copy or export!", "success");
      } else {
        sounds.click();
      }
      return next;
    });
  };

  // Keyboard shortcuts while Scrying Mirror is active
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

      if (e.key === " ") {
        e.preventDefault();
        toggleFreeze();
      } else if (e.key === "[") {
        e.preventDefault();
        setCols((c) => {
          const next = Math.max(36, c - 8);
          sounds.slide(next);
          return next;
        });
      } else if (e.key === "]") {
        e.preventDefault();
        setCols((c) => {
          const next = Math.min(148, c + 8);
          sounds.slide(next);
          return next;
        });
      } else if (e.key.toLowerCase() === "x") {
        e.preventDefault();
        sounds.toggle();
        setMirrorFlip((v) => !v);
      } else if (e.key.toLowerCase() === "i") {
        e.preventDefault();
        sounds.toggle();
        setInvert((v) => !v);
      } else if (e.key.toLowerCase() === "c") {
        e.preventDefault();
        sounds.click();
        setColorMode((prev) => {
          const idx = MIRROR_COLOR_OPTIONS.findIndex((c) => c.value === prev);
          return MIRROR_COLOR_OPTIONS[
            (idx + 1) % MIRROR_COLOR_OPTIONS.length
          ].value;
        });
      } else if (e.key.toLowerCase() === "s") {
        e.preventDefault();
        sounds.click();
        setStyle((prev) => {
          const idx = MIRROR_STYLE_OPTIONS.findIndex((s) => s.value === prev);
          return MIRROR_STYLE_OPTIONS[
            (idx + 1) % MIRROR_STYLE_OPTIONS.length
          ].value;
        });
      } else if (e.key.toLowerCase() === "h") {
        e.preventDefault();
        sounds.toggle();
        setShowHud((v) => !v);
      } else if (e.key.toLowerCase() === "r") {
        e.preventDefault();
        sounds.click();
        setStyle(
          MIRROR_STYLE_OPTIONS[
            Math.floor(Math.random() * MIRROR_STYLE_OPTIONS.length)
          ].value,
        );
        setColorMode(
          MIRROR_COLOR_OPTIONS[
            Math.floor(Math.random() * MIRROR_COLOR_OPTIONS.length)
          ].value,
        );
      }
    };

    globalThis.addEventListener("keydown", onKey);
    return () => globalThis.removeEventListener("keydown", onKey);
  }, [blocked, source]);

  const htmlOutput = useMemo(
    () => (grid && grid.hasNativeColor ? gridToHtml(grid) : ""),
    [grid],
  );

  return (
    <div class="flex-1 min-h-0 flex flex-col relative overflow-hidden">
      {/* Hidden video element kept decoded offscreen (not display:none) */}
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted
        aria-hidden="true"
        style="position: fixed; width: 1px; height: 1px; opacity: 0.01; pointer-events: none; left: -9999px; top: 0;"
      />

      {/* Camera shutter flash pulse */}
      {flashSnap && (
        <div
          class="absolute inset-0 z-30 pointer-events-none"
          style="background: rgba(255, 247, 238, 0.35);"
          aria-hidden="true"
        />
      )}

      {/* Full-Panel Live ASCII Canvas */}
      <div
        ref={viewportRef}
        class="flex-1 min-h-0 relative flex items-center justify-center overflow-hidden p-2"
      >
        {/* Whisper-quiet top live status + source toggle (no floating boxes) */}
        <div class="absolute top-1.5 left-3 right-3 z-20 flex items-center justify-between gap-2 font-mono text-[10px] sm:text-[11px] pointer-events-none">
          <div
            class="pointer-events-auto inline-flex items-center gap-1.5 px-1.5 py-0.5 rounded-[2px] font-bold lowercase"
            style="background: rgba(10, 11, 15, 0.78); color: var(--crt-ink);"
          >
            <span
              class={!isFrozen && (source === "camera" || source === "synth")
                ? "animate-pulse"
                : ""}
              style={isFrozen
                ? "color: var(--crt-cyan);"
                : source === "camera"
                ? "color: var(--crt-accent);"
                : source === "synth"
                ? "color: var(--crt-secondary);"
                : "color: var(--crt-ink-muted);"}
              aria-hidden="true"
            >
              {isFrozen ? "◆" : "●"}
            </span>
            <span>
              {isFrozen
                ? "frozen"
                : source === "camera"
                ? "live"
                : source === "synth"
                ? "synth"
                : source === "connecting"
                ? "tuning..."
                : "standby"}
            </span>
            {grid && (
              <span class="opacity-55">
                {grid.width}×{grid.height}
              </span>
            )}
          </div>

          <div
            class="pointer-events-auto inline-flex items-center gap-1 px-1 rounded-[2px]"
            style="background: rgba(10, 11, 15, 0.78);"
          >
            {source === "synth" && (
              <TuiButton
                size="xs"
                tone="secondary"
                onClick={() => startCamera()}
                title="Try connecting to live webcam"
              >
                cam
              </TuiButton>
            )}
            {source === "camera" && (
              <TuiButton
                size="xs"
                onClick={() => startSynthSignal()}
                title="Switch to procedural synth wave signal"
              >
                synth
              </TuiButton>
            )}
            <TuiButton
              size="xs"
              tone={!showHud ? "accent" : "ghost"}
              onClick={() => setShowHud((v) => !v)}
              title="Toggle mirror controls (H)"
            >
              {showHud ? "hide" : "hud"}
            </TuiButton>
          </div>
        </div>

        {/* Connecting State */}
        {source === "connecting" && (
          <div class="text-center font-mono space-y-3 px-4">
            <pre
              class="text-xs sm:text-sm leading-tight"
              style="color: var(--crt-accent); text-shadow: 0 0 12px var(--crt-top-bar-glow);"
              aria-hidden="true"
            >
{`  ╭──────────────────────────╮
  │  ░▒▓█ TUNING MIRROR █▓▒░ │
  ╰──────────────────────────╯`}
            </pre>
            <p
              class="text-xs font-bold"
              style="color: var(--crt-secondary);"
            >
              requesting camera access...
            </p>
            <div class="pt-1">
              <TuiButton
                size="sm"
                tone="cyan"
                framed
                onClick={() => startSynthSignal()}
              >
                ▸ use synth signal
              </TuiButton>
            </div>
          </div>
        )}

        {/* Camera Unavailable — Crisp Terminal Recovery */}
        {source === "error" && (
          <div
            class="max-w-md w-full mx-auto p-4 sm:p-5 rounded-[2px] border font-mono text-center space-y-3"
            style="background: rgba(10, 11, 15, 0.94); border-color: var(--crt-secondary, #FFB482);"
          >
            <p
              class="text-xs font-bold tracking-widest uppercase"
              style="color: var(--crt-secondary);"
            >
              ── no camera lock ──
            </p>
            <p
              class="text-xs leading-relaxed"
              style="color: var(--crt-ink);"
            >
              {errorMsg ||
                "Camera unavailable. Check permissions or launch the synth feed."}
            </p>
            <div class="flex flex-wrap items-center justify-center gap-2 pt-1">
              <TuiButton
                size="sm"
                active
                onClick={() => startCamera()}
              >
                ▸ retry cam
              </TuiButton>
              <TuiButton
                size="sm"
                tone="cyan"
                framed
                onClick={() => startSynthSignal()}
              >
                synth feed
              </TuiButton>
              <TuiButton size="sm" onClick={onExit}>
                home
              </TuiButton>
            </div>
          </div>
        )}

        {/* Live / Frozen ASCII Display Frame */}
        {(source === "camera" || source === "synth") && grid && (
          <TuiFitArt
            plain={grid.plain}
            html={htmlOutput || undefined}
            grid={grid}
            fitHeight
            maxScale={2.2}
            baseFontPx={12}
            lineHeight={1.1}
            padTop={26}
            padBottom={6}
            padX={8}
            selectable={isFrozen}
            measureKey={`${grid.width}x${grid.height}`}
            preStyle={htmlOutput
              ? "color: var(--crt-ink); text-shadow: 0 0 5px var(--crt-accent-soft);"
              : "color: var(--crt-accent); text-shadow: 0 0 8px var(--crt-top-bar-glow);"}
            title="Scrying Mirror Frame"
          />
        )}
      </div>

      {/* Tight 2-Row Docked Terminal HUD Bar (Zero Orphan Rows / Dead Space) */}
      {(source === "camera" || source === "synth") && showHud && (
        <div
          class="shrink-0 border-t px-2.5 sm:px-4 py-1.5 space-y-1"
          style="border-color: var(--crt-border-subtle); background: rgba(10, 11, 15, 0.94);"
        >
          {/* Row 1: Freeze + Style + Color + Flags */}
          <div class="flex flex-wrap items-center justify-between gap-x-1.5 gap-y-1">
            <div class="flex flex-wrap items-center gap-1.5 sm:gap-2 min-w-0">
              <TuiButton
                size="xs"
                tone={isFrozen ? "cyan" : "accent"}
                active={isFrozen}
                framed={!isFrozen}
                onClick={toggleFreeze}
                title="Freeze / resume frame (Space)"
              >
                {isFrozen ? "▸ resume" : "● freeze"}
              </TuiButton>

              <TuiSelect
                label="style"
                value={style}
                options={MIRROR_STYLE_OPTIONS}
                onChange={setStyle}
                openUp
                hideLabelOnMobile
                menuTitle="CHARSET"
              />

              <TuiSelect
                label="color"
                value={colorMode}
                options={MIRROR_COLOR_OPTIONS}
                onChange={setColorMode}
                openUp
                hideLabelOnMobile
                menuTitle="PALETTE"
              />
            </div>

            <div class="flex items-center gap-0.5 sm:gap-1 shrink-0">
              {source === "camera" && (
                <TuiButton
                  size="xs"
                  led
                  ledOn={mirrorFlip}
                  onClick={() => setMirrorFlip((v) => !v)}
                  title="Mirror horizontal flip (X)"
                >
                  flip
                </TuiButton>
              )}
              <TuiButton
                size="xs"
                led
                ledOn={invert}
                onClick={() => setInvert((v) => !v)}
                title="Invert luminance (I)"
              >
                inv
              </TuiButton>
            </div>
          </div>

          {/* Row 2: Density Slider + Export Flush On One Line */}
          <div
            class="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 pt-1 border-t"
            style="border-color: rgba(255, 255, 255, 0.06);"
          >
            <div class="flex items-center gap-2 min-w-0">
              <TuiAsciiSlider
                label="res"
                value={cols}
                min={36}
                max={148}
                step={4}
                blocks={5}
                onChange={setCols}
              />
              <TuiDivider className="hidden md:inline" />
              <span
                class="hidden md:inline font-mono text-[10px] opacity-50"
                style="color: var(--crt-ink-muted);"
              >
                [space] freeze · [c] color
              </span>
            </div>

            {grid && (
              <div class="flex items-center gap-0.5 sm:gap-1 shrink-0 ml-auto">
                <TuiButton
                  size="xs"
                  onClick={() =>
                    downloadText(grid.plain, htmlOutput, "scrying-mirror")}
                >
                  txt
                </TuiButton>
                <TuiButton
                  size="xs"
                  onClick={() =>
                    downloadPNG(
                      ".ascii-display",
                      "scrying-mirror",
                      grid,
                      true,
                    )}
                >
                  png
                </TuiButton>
                <CopyMenu
                  plainText={grid.plain}
                  htmlContent={htmlOutput || undefined}
                  grid={grid}
                  filename="scrying-mirror"
                  title="Scrying Mirror Frame"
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
