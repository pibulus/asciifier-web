// ===================================================================
// SCRYING MIRROR VIEW - Full-Panel Live ASCII Webcam + Synth Signal
// ===================================================================
// Transforms the entire CRT panel into a live, edge-to-edge ASCII
// camera mirror (or procedural animated Synth Signal if no webcam is
// attached / permission denied), with Spacebar freeze-frame snapshot,
// live palette/style/density controls, HUD hide, and 6-format export.
// deno-lint-ignore-file react-no-danger -- HTML spans are escaped locally by ansi-engine.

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
import { TuiAsciiSlider, TuiButton } from "./TuiPrimitives.tsx";

const MIRROR_STYLES: { id: CharacterStyle; label: string }[] = [
  { id: "blocks", label: "BLOCKS" },
  { id: "classic", label: "CLASSIC" },
  { id: "shades", label: "SHADES" },
  { id: "retro", label: "RETRO" },
  { id: "dots", label: "DOTS" },
  { id: "geometric", label: "GEO" },
  { id: "minimal", label: "MIN" },
  { id: "hearts", label: "HEARTS" },
];

const MIRROR_COLORS: { id: ImageColorMode; label: string }[] = [
  { id: "asciifier", label: "SUNSET" },
  { id: "color", label: "PHOTO" },
  { id: "softstack-neon", label: "NEON" },
  { id: "cyber", label: "CYBER" },
  { id: "toxic", label: "PHOSPHOR" },
  { id: "amber", label: "AMBER" },
  { id: "rainbow", label: "RAINBOW" },
  { id: "none", label: "MONO" },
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
  onToggleFullscreen,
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
  }, [isFullscreen]);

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

      // Pause redraws when document is hidden (GPU / battery discipline)
      if (
        typeof document !== "undefined" && document.hidden
      ) {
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
          // Match viewport aspect ratio for edge-to-edge synth plasma fill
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
      // If user already switched to Synth Signal or unmounted, silently ignore stale failure!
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
      ? "FROZEN"
      : source === "camera"
      ? "LIVE CAM"
      : source === "synth"
      ? "SYNTH SIGNAL"
      : "STANDBY";
    onTelemetry?.(
      `${tag} · ${grid.width}×${grid.height} · ${style.toUpperCase()}`,
    );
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
      } else if (e.key.toLowerCase() === "h") {
        e.preventDefault();
        sounds.toggle();
        setShowHud((v) => !v);
      } else if (e.key.toLowerCase() === "r") {
        e.preventDefault();
        sounds.click();
        setStyle(
          MIRROR_STYLES[Math.floor(Math.random() * MIRROR_STYLES.length)].id,
        );
        setColorMode(
          MIRROR_COLORS[Math.floor(Math.random() * MIRROR_COLORS.length)].id,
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

  // Fill the entire CRT display seamlessly
  const computedFontPx = useMemo(() => {
    if (!grid || grid.width <= 0 || grid.height <= 0) return 10;
    const charAspect = 0.61;
    const lineHeight = 1.1;
    const byWidth = viewportBox.w / (grid.width * charAspect);
    const byHeight = viewportBox.h / (grid.height * lineHeight);
    return Math.max(4.5, Math.min(28, Math.min(byWidth, byHeight)));
  }, [grid?.width, grid?.height, viewportBox]);

  const cycleStyle = (delta: number) => {
    const idx = MIRROR_STYLES.findIndex((s) => s.id === style);
    setStyle(
      MIRROR_STYLES[(idx + delta + MIRROR_STYLES.length) % MIRROR_STYLES.length]
        .id,
    );
  };

  const cycleColor = (delta: number) => {
    const idx = MIRROR_COLORS.findIndex((c) => c.id === colorMode);
    setColorMode(
      MIRROR_COLORS[(idx + delta + MIRROR_COLORS.length) % MIRROR_COLORS.length]
        .id,
    );
  };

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
        {/* Top-left live status badge + top-right quick toggle */}
        <div class="absolute top-2.5 left-3 right-3 z-20 flex items-center justify-between gap-2 pointer-events-none">
          <div
            class="pointer-events-auto inline-flex items-center gap-2 px-2.5 py-1 rounded-md border font-mono text-[10px] sm:text-[11px] font-black tracking-wider uppercase"
            style="background: rgba(10, 11, 15, 0.82); border-color: var(--crt-border-subtle); color: var(--crt-ink); backdrop-filter: blur(6px);"
          >
            <span
              class={`w-2 h-2 rounded-full ${
                !isFrozen && (source === "camera" || source === "synth")
                  ? "animate-pulse"
                  : ""
              }`}
              style={isFrozen
                ? "background: var(--crt-cyan); box-shadow: 0 0 8px var(--crt-cyan);"
                : source === "camera"
                ? "background: var(--crt-accent); box-shadow: 0 0 8px var(--crt-accent);"
                : source === "synth"
                ? "background: var(--crt-secondary); box-shadow: 0 0 8px var(--crt-secondary);"
                : "background: #8e8599;"}
              aria-hidden="true"
            />
            <span>
              {isFrozen
                ? "FROZEN SNAPSHOT"
                : source === "camera"
                ? "LIVE SCRYING MIRROR"
                : source === "synth"
                ? "SYNTH SIGNAL MIRROR"
                : source === "connecting"
                ? "TUNING CAMERA..."
                : "SIGNAL STANDBY"}
            </span>
            {grid && (
              <span class="opacity-65 hidden sm:inline">
                {grid.width}×{grid.height}
              </span>
            )}
          </div>

          <div class="pointer-events-auto flex items-center gap-1.5">
            {source === "synth" && (
              <TuiButton
                size="xs"
                tone="secondary"
                className="!bg-[#0A0B0F]/85 backdrop-blur-sm"
                onClick={() => startCamera()}
                title="Try connecting to live webcam"
              >
                USE WEBCAM
              </TuiButton>
            )}
            {source === "camera" && (
              <TuiButton
                size="xs"
                className="!bg-[#0A0B0F]/85 backdrop-blur-sm"
                onClick={() => startSynthSignal()}
                title="Switch to procedural synth wave signal"
              >
                SYNTH
              </TuiButton>
            )}
            <TuiButton
              size="xs"
              hotkey="H"
              active={!showHud}
              className={!showHud ? "" : "!bg-[#0A0B0F]/85 backdrop-blur-sm"}
              onClick={() => setShowHud((v) => !v)}
              title="Toggle studio-glass HUD (H)"
            >
              {showHud ? "HIDE HUD" : "HUD"}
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
              class="text-xs sm:text-sm font-bold"
              style="color: var(--crt-secondary);"
            >
              Requesting camera access for live ASCII feed...
            </p>
            <div class="pt-1">
              <TuiButton
                size="sm"
                tone="cyan"
                onClick={() => startSynthSignal()}
              >
                USE SYNTH SIGNAL INSTEAD
              </TuiButton>
            </div>
          </div>
        )}

        {/* Camera Unavailable / Permission Denied — Friendly Recovery + Synth Fallback */}
        {source === "error" && (
          <div
            class="max-w-lg w-full mx-auto p-5 sm:p-6 rounded-xl border-2 font-mono text-center space-y-4"
            style="background: rgba(14, 13, 22, 0.92); border-color: var(--crt-secondary, #FFB482); box-shadow: 0 0 28px var(--crt-bot-bar-glow);"
          >
            <p
              class="text-xs font-black tracking-widest uppercase"
              style="color: var(--crt-secondary);"
            >
              ── NO CAMERA LOCK ──
            </p>
            <p
              class="text-xs sm:text-sm leading-relaxed font-bold"
              style="color: var(--crt-ink);"
            >
              {errorMsg ||
                "Camera unavailable right now. Check browser permissions or launch the Synth Signal feed."}
            </p>
            <div class="flex flex-wrap items-center justify-center gap-2 pt-1">
              <TuiButton
                size="sm"
                tone="accent"
                onClick={() => startCamera()}
              >
                RETRY CAMERA
              </TuiButton>
              <TuiButton
                size="sm"
                tone="cyan"
                onClick={() => startSynthSignal()}
              >
                LAUNCH SYNTH SIGNAL
              </TuiButton>
              <TuiButton size="sm" onClick={onExit}>
                BACK HOME
              </TuiButton>
            </div>
          </div>
        )}

        {/* Live / Frozen ASCII Display Frame */}
        {(source === "camera" || source === "synth") && grid && (
          htmlOutput
            ? (
              <pre
                class="ascii-display font-mono font-bold select-none"
                style={`font-size: ${computedFontPx}px; line-height: 1.1; color: var(--crt-ink); text-shadow: 0 0 5px var(--crt-accent-soft);`}
                dangerouslySetInnerHTML={{ __html: htmlOutput }}
              />
            )
            : (
              <pre
                class="ascii-display font-mono font-bold select-none"
                style={`font-size: ${computedFontPx}px; line-height: 1.1; color: var(--crt-accent); text-shadow: 0 0 8px var(--crt-top-bar-glow);`}
              >
                {grid.plain}
              </pre>
            )
        )}

        {/* Proximity Studio-Glass Floating HUD Bar (Hexbloop-inspired!) */}
        {(source === "camera" || source === "synth") && showHud && (
          <div
            class={`absolute bottom-2.5 left-2.5 right-2.5 z-20 rounded-xl border px-2.5 sm:px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 transition-opacity duration-200 ${
              isFullscreen
                ? "opacity-65 hover:opacity-100 focus-within:opacity-100"
                : "opacity-95"
            }`}
            style="background: rgba(10, 11, 16, 0.86); border-color: var(--crt-border-subtle); backdrop-filter: blur(10px); -webkit-backdrop-filter: blur(10px);"
          >
            {/* Left controls: Freeze + Style + Color + Density + Flips */}
            <div class="flex flex-wrap items-center gap-1.5 sm:gap-2">
              <TuiButton
                size="xs"
                tone={isFrozen ? "cyan" : "accent"}
                active={isFrozen}
                hotkey="SPC"
                onClick={toggleFreeze}
              >
                {isFrozen ? "RESUME" : "FREEZE"}
              </TuiButton>

              <div
                class="inline-flex items-center rounded-md border overflow-hidden font-mono text-[10px] sm:text-[11px]"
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
                  aria-label="Previous mirror charset"
                >
                  ◀
                </button>
                <span
                  class="px-1.5 py-1 font-black uppercase min-w-[66px] text-center"
                  style="color: var(--crt-ink);"
                >
                  {MIRROR_STYLES.find((s) => s.id === style)?.label}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    sounds.click();
                    cycleStyle(1);
                  }}
                  class="px-1.5 py-1 hover:bg-white/10 font-bold"
                  style="color: var(--crt-secondary);"
                  aria-label="Next mirror charset"
                >
                  ▶
                </button>
              </div>

              <div
                class="inline-flex items-center rounded-md border overflow-hidden font-mono text-[10px] sm:text-[11px]"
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
                  aria-label="Previous mirror palette"
                >
                  ◀
                </button>
                <span
                  class="px-1.5 py-1 font-black uppercase min-w-[68px] text-center"
                  style="color: var(--crt-accent);"
                >
                  {MIRROR_COLORS.find((c) => c.id === colorMode)?.label}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    sounds.click();
                    cycleColor(1);
                  }}
                  class="px-1.5 py-1 hover:bg-white/10 font-bold"
                  style="color: var(--crt-cyan);"
                  aria-label="Next mirror palette"
                >
                  ▶
                </button>
              </div>

              <TuiAsciiSlider
                label="RES"
                value={cols}
                min={36}
                max={148}
                step={4}
                blocks={8}
                onChange={setCols}
              />

              {source === "camera" && (
                <TuiButton
                  size="xs"
                  led
                  ledOn={mirrorFlip}
                  hotkey="X"
                  onClick={() => setMirrorFlip((v) => !v)}
                >
                  FLIP
                </TuiButton>
              )}

              <TuiButton
                size="xs"
                led
                ledOn={invert}
                hotkey="I"
                onClick={() => setInvert((v) => !v)}
              >
                INV
              </TuiButton>
            </div>

            {/* Right controls: Export & Fullscreen */}
            <div class="flex flex-wrap items-center gap-1.5 ml-auto">
              {grid && (
                <>
                  <TuiButton
                    size="xs"
                    onClick={() =>
                      downloadText(grid.plain, htmlOutput, "scrying-mirror")}
                  >
                    TXT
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
                    PNG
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
                </>
              )}
              <TuiButton
                size="xs"
                tone="secondary"
                hotkey="F"
                active={isFullscreen}
                onClick={onToggleFullscreen}
              >
                {isFullscreen ? "EXIT FULL" : "FULL"}
              </TuiButton>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
