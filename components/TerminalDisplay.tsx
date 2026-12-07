// ===================================================================
// TERMINAL DISPLAY - Unified Output Stage (Image, Text, Gallery)
// ===================================================================
// Shared CRT output frame with Hexbloop-style chromatic glow,
// zoom/wrap/FX bar, and the 6-format Copy Menu.
// deno-lint-ignore-file react-no-danger -- htmlContent is generated locally as escaped span markup.

import { type ComponentChildren } from "preact";
import { useRef, useState } from "preact/hooks";
import { type AnsiArtGrid } from "../utils/ansi-engine.ts";
import {
  downloadPNG,
  downloadText,
  htmlOrTextToGrid,
} from "../utils/exportUtils.ts";
import { sounds } from "../utils/sounds.ts";
import { TypedWriter } from "./TypedWriter.tsx";
import { CopyMenu } from "./CopyMenu.tsx";

const TYPE_REVEAL_MAX_CHARS = 4000;

export type StageVisualFx =
  | "hexglow"
  | "none"
  | "neon"
  | "glitch"
  | "hologram"
  | "retro";

const STAGE_FX_CYCLE: { id: StageVisualFx; label: string }[] = [
  { id: "hexglow", label: "HEXGLOW" },
  { id: "neon", label: "NEON" },
  { id: "glitch", label: "CHROMA" },
  { id: "hologram", label: "HOLO" },
  { id: "retro", label: "CRT" },
  { id: "none", label: "RAW" },
];

function getVisualEffectStyle(effect?: string): string {
  switch (effect) {
    case "hexglow":
      return "filter: saturate(1.18) brightness(1.06); text-shadow: -0.6px 0 1px rgba(255, 79, 163, 0.35), 0.6px 0 1px rgba(56, 242, 255, 0.35), 0 0 8px rgba(255, 79, 163, 0.2);";
    case "neon":
      return "filter: saturate(1.7) brightness(1.16); text-shadow: 0 0 4px currentColor, 0 0 10px currentColor;";
    case "glitch":
      return "filter: saturate(1.8) contrast(1.25); text-shadow: -2px 0 2px rgba(255, 50, 180, 0.85), 2px 0 2px rgba(40, 240, 255, 0.85);";
    case "thermal":
      return "filter: saturate(1.8) contrast(1.4) brightness(1.15); text-shadow: 0 0 8px #ff6b1a, 0 0 16px #ff2947;";
    case "hologram":
      return "filter: saturate(1.5) brightness(1.25); text-shadow: 0 0 8px currentColor, 0 0 18px rgba(56, 242, 255, 0.65), 0 0 26px rgba(255, 79, 163, 0.55);";
    case "retro":
      return "filter: saturate(1.2) contrast(1.12); text-shadow: 0 0 3px currentColor, 0 0 7px rgba(43, 255, 136, 0.35);";
    case "none":
    default:
      return "filter: none; text-shadow: none;";
  }
}

interface TerminalDisplayProps {
  /** Plain text content to display */
  content: string;
  /** HTML content with color spans (optional) */
  htmlContent?: string;
  /** Structured ANSI grid for lossless Discord/Bash/Python/PNG exports */
  ansiGrid?: AnsiArtGrid | null;
  /** Whether content is currently loading */
  isLoading?: boolean;
  /** Filename for downloads (without extension) */
  filename?: string;
  /** Stage badge shown next to terminal path (e.g. font or piece title) */
  badge?: string;
  /** Optional shuffle handler */
  onShuffle?: () => void;
  /** Label for shuffle button */
  shuffleLabel?: string;
  /** Terminal title bar path */
  terminalPath?: string;
  /** Whether to show shuffle button */
  showShuffleButton?: boolean;
  /** Whether to show copy/download controls */
  showExportButtons?: boolean;
  /** Initial / controlled visual effect */
  visualEffect?: string;
  /** Type reveal toggle */
  typeReveal?: boolean;
  /** Custom empty-state node inside the unified stage */
  emptyState?: ComponentChildren;
  /** Optional left-side footer actions (e.g., favorite star, new image) */
  footerLeft?: ComponentChildren;
  /** Ambient stage glow color (subtle Hexbloop chromatic halo) */
  glowColor?: string;
  /** Compact height option */
  stageHeightClass?: string;
}

export function TerminalDisplay({
  content,
  htmlContent,
  ansiGrid,
  isLoading = false,
  filename = "ascii-art",
  badge,
  onShuffle,
  shuffleLabel = "SHUFFLE",
  terminalPath = "~/stage/output.ans",
  showShuffleButton = false,
  showExportButtons = true,
  visualEffect,
  typeReveal = false,
  emptyState,
  footerLeft,
  glowColor,
  stageHeightClass = "min-h-[260px] h-[44dvh] max-h-[500px]",
}: TerminalDisplayProps) {
  const [zoom, setZoom] = useState(100);
  const [wrapLines, setWrapLines] = useState(false);
  const [internalFx, setInternalFx] = useState<StageVisualFx>("hexglow");

  const activeFx = visualEffect && visualEffect !== "none"
    ? visualEffect
    : internalFx;

  const frameRef = useRef<HTMLDivElement>(null);
  const tiltQueuedRef = useRef(false);
  const tiltRef = useRef({ x: 0.5, y: 0.5, hover: 0 });

  const applyTilt = () => {
    tiltQueuedRef.current = false;
    const el = frameRef.current;
    if (!el) return;
    const { x, y, hover } = tiltRef.current;
    el.style.setProperty("--tilt-x", String(x));
    el.style.setProperty("--tilt-y", String(y));
    el.style.setProperty("--holo-hover", String(hover));
  };

  const queueTilt = () => {
    if (!tiltQueuedRef.current) {
      tiltQueuedRef.current = true;
      requestAnimationFrame(applyTilt);
    }
  };

  const handleMouseMove = (e: MouseEvent) => {
    const rect = (e.currentTarget as Element).getBoundingClientRect();
    tiltRef.current.x = (e.clientX - rect.left) / rect.width;
    tiltRef.current.y = (e.clientY - rect.top) / rect.height;
    queueTilt();
  };

  const setHovered = (hover: number) => {
    tiltRef.current.hover = hover;
    queueTilt();
  };

  const cycleFx = () => {
    sounds.toggle();
    const idx = STAGE_FX_CYCLE.findIndex((item) => item.id === internalFx);
    const next = STAGE_FX_CYCLE[(idx + 1) % STAGE_FX_CYCLE.length];
    setInternalFx(next.id);
  };

  const isHolo = activeFx === "hologram";
  const tiltStyle = isHolo
    ? "transform: perspective(1000px) rotateY(calc((var(--tilt-x, 0.5) - 0.5) * var(--holo-hover, 0) * 12deg)) rotateX(calc((0.5 - var(--tilt-y, 0.5)) * var(--holo-hover, 0) * 12deg)); transition: transform 0.15s ease-out; will-change: transform;"
    : "";

  const customStyle =
    `color: #2BFF88; line-height: 1.2; margin: 0; padding: 0; display: block; text-align: left; text-indent: 0; font-weight: 800; font-size: calc(${
      zoom * 0.01
    } * clamp(0.45rem, 1.15vw, 1.05rem)); white-space: ${
      wrapLines ? "pre-wrap" : "pre"
    }; word-break: ${wrapLines ? "break-all" : "normal"}; ${
      getVisualEffectStyle(activeFx)
    }`;

  const shouldType = typeReveal && content.length > 0 &&
    content.length <= TYPE_REVEAL_MAX_CHARS;

  const hasContent = Boolean(content);
  const resolvedGrid = ansiGrid ??
    (hasContent ? htmlOrTextToGrid(content, htmlContent) : null);

  const handleDownloadText = () => {
    downloadText(content, htmlContent || "", filename);
  };

  const handleDownloadPNG = async () => {
    await downloadPNG(
      ".ascii-display",
      filename,
      resolvedGrid,
      activeFx !== "none",
    );
  };

  const stageShadow = glowColor
    ? `box-shadow: 6px 6px 0 var(--color-border, #1E1714), 0 0 32px -6px ${glowColor};`
    : "box-shadow: 6px 6px 0 var(--color-border, #1E1714), 0 0 28px -8px var(--stage-glow, rgba(255, 79, 163, 0.35));";

  const activeFxLabel =
    STAGE_FX_CYCLE.find((item) => item.id === activeFx)?.label ??
      activeFx.toUpperCase();

  return (
    <div
      ref={frameRef}
      class="rounded-2xl sm:rounded-3xl border-3 sm:border-4 overflow-visible relative stage-shell"
      style={`background-color: #0D0B14; border-color: var(--color-border, #1E1714); ${stageShadow} ${tiltStyle}`}
      onMouseMove={handleMouseMove}
      onMouseEnter={() => setHovered(1)}
      onMouseLeave={() => setHovered(0)}
    >
      {isHolo && (
        <div
          class="absolute inset-0 pointer-events-none z-20 rounded-2xl sm:rounded-3xl transition-opacity duration-300"
          style={`
            background: linear-gradient(
              115deg,
              transparent 10%,
              rgba(56, 242, 255, 0.35) 35%,
              rgba(255, 79, 163, 0.4) 50%,
              rgba(255, 228, 94, 0.3) 65%,
              transparent 90%
            );
            background-position:
              calc(var(--tilt-x, 0.5) * 150% - 25%)
              calc(var(--tilt-y, 0.5) * 150% - 25%);
            background-size: 160% 160%;
            mix-blend-mode: color-dodge;
            opacity: calc(var(--holo-hover, 0) * 0.72);
          `}
        />
      )}

      {/* Unified Stage Header Bar */}
      <div
        class="px-3.5 sm:px-4 py-2.5 sm:py-3 border-b-3 sm:border-b-4 rounded-t-[13px] sm:rounded-t-[20px] flex flex-wrap items-center justify-between gap-2"
        style="background: linear-gradient(90deg, #161224 0%, #110E1B 100%); border-color: rgba(255, 255, 255, 0.12);"
      >
        <div class="flex items-center gap-2.5 min-w-0">
          <div class="flex space-x-1.5 flex-shrink-0" aria-hidden="true">
            <span class="w-3 h-3 rounded-full bg-[#FF5E7E] inline-block" />
            <span class="w-3 h-3 rounded-full bg-[#FFD84D] inline-block" />
            <span class="w-3 h-3 rounded-full bg-[#2BFF88] inline-block" />
          </div>
          <span class="text-[11px] sm:text-xs font-mono text-[#9DE8C7] opacity-80 truncate">
            {terminalPath}
          </span>
          {badge && (
            <span class="hidden sm:inline-block px-2 py-0.5 rounded-md font-mono text-[10px] font-black tracking-wide uppercase bg-[#241D38] text-[#FF85C2] border border-[#FF4FA3]/40 truncate max-w-[180px]">
              {badge}
            </span>
          )}
        </div>

        {/* Stage Controls: FX, Wrap, Zoom */}
        <div class="flex items-center gap-1.5 sm:gap-2 flex-shrink-0">
          {!visualEffect && (
            <button
              type="button"
              onClick={cycleFx}
              class="px-2 py-0.5 text-[10px] font-mono font-bold border rounded-md transition-colors hover:bg-[#FF4FA3] hover:text-[#0D0B14]"
              style="color: #FF85C2; border-color: rgba(255, 79, 163, 0.45); background-color: rgba(255, 79, 163, 0.1);"
              title="Cycle CRT / Hexbloop glow effect"
            >
              FX:{activeFxLabel}
            </button>
          )}

          {hasContent && (
            <>
              <button
                type="button"
                onClick={() => {
                  sounds.click();
                  setWrapLines(!wrapLines);
                }}
                class="px-2 py-0.5 text-[10px] font-mono font-bold border rounded-md transition-colors hover:bg-[#38F2FF] hover:text-[#0D0B14]"
                style={`color: #38F2FF; border-color: ${
                  wrapLines ? "#38F2FF" : "rgba(56, 242, 255, 0.35)"
                }; background-color: ${
                  wrapLines ? "rgba(56, 242, 255, 0.16)" : "transparent"
                };`}
                title="Toggle line wrap"
              >
                WRAP:{wrapLines ? "ON" : "OFF"}
              </button>

              <div
                class="flex items-center border rounded-md overflow-hidden"
                style="border-color: rgba(43, 255, 136, 0.35);"
              >
                <button
                  type="button"
                  onClick={() => {
                    sounds.click();
                    setZoom((z) => Math.max(40, z - 10));
                  }}
                  class="px-1.5 py-0.5 text-[10px] font-mono font-bold text-[#2BFF88] hover:bg-[#2BFF88] hover:text-[#0D0B14] transition-colors"
                  style="border-right: 1px solid rgba(43, 255, 136, 0.3);"
                  title="Zoom out"
                >
                  A-
                </button>
                <span class="px-1.5 text-[9px] font-mono text-[#2BFF88] min-w-[32px] text-center">
                  {zoom}%
                </span>
                <button
                  type="button"
                  onClick={() => {
                    sounds.click();
                    setZoom((z) => Math.min(220, z + 10));
                  }}
                  class="px-1.5 py-0.5 text-[10px] font-mono font-bold text-[#2BFF88] hover:bg-[#2BFF88] hover:text-[#0D0B14] transition-colors"
                  style="border-left: 1px solid rgba(43, 255, 136, 0.3);"
                  title="Zoom in"
                >
                  A+
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Unified Stage Content Viewport */}
      <div
        class={`p-3 sm:p-6 md:p-7 overflow-auto custom-scrollbar relative ${stageHeightClass} ${
          !hasContent && emptyState ? "flex items-center justify-center" : ""
        }`}
        style="background: radial-gradient(circle at 50% 0%, rgba(255, 79, 163, 0.08) 0%, rgba(56, 242, 255, 0.03) 45%, #0D0B14 100%);"
      >
        {isLoading && !content
          ? (
            <div class="flex items-start justify-start w-full pt-2 pl-2">
              <pre class="font-mono text-lg text-[#2BFF88]">
                <span class="blinking-cursor">█</span>
              </pre>
            </div>
          )
          : !hasContent && emptyState
          ? emptyState
          : htmlContent
          ? (
            shouldType
              ? (
                <TypedWriter
                  text={content}
                  htmlText={htmlContent}
                  speed={2}
                  className="ascii-display font-mono"
                  style={customStyle}
                />
              )
              : (
                <pre
                  class="ascii-display font-mono"
                  style={customStyle}
                  dangerouslySetInnerHTML={{ __html: htmlContent }}
                />
              )
          )
          : hasContent
          ? (
            shouldType
              ? (
                <TypedWriter
                  text={content}
                  speed={2}
                  className="ascii-display font-mono"
                  style={customStyle}
                />
              )
              : (
                <pre class="ascii-display font-mono" style={customStyle}>
                  {content}
                </pre>
              )
          )
          : null}
      </div>

      {/* Unified Export & Action Bar */}
      {(hasContent && (showExportButtons || showShuffleButton || footerLeft)) &&
        (
          <div
            class="border-t-3 sm:border-t-4 p-3 sm:p-4 rounded-b-[13px] sm:rounded-b-[20px] flex flex-wrap items-center justify-between gap-2.5 sm:gap-3"
            style="background: linear-gradient(90deg, #161224 0%, #110E1B 100%); border-color: rgba(255, 255, 255, 0.12);"
          >
            {/* Left slot: Shuffle / Custom controls */}
            <div class="flex flex-wrap items-center gap-2">
              {showShuffleButton && onShuffle && (
                <button
                  type="button"
                  onClick={onShuffle}
                  onMouseEnter={() => sounds.hover()}
                  class="px-4 py-2.5 sm:px-5 sm:py-3 border-3 sm:border-4 rounded-xl sm:rounded-2xl font-mono font-black text-xs sm:text-sm shadow-brutal-lg hover:shadow-brutal-xl hover:-translate-y-0.5 transition-all active:scale-95"
                  style="background-color: #FFD84D; color: #1E1714; border-color: var(--color-border, #1E1714);"
                  title="Shuffle next"
                >
                  {shuffleLabel}
                </button>
              )}
              {footerLeft}
            </div>

            {/* Right slot: Save PNG, Save TXT, and Multi-Format Copy Menu */}
            {showExportButtons && (
              <div class="flex flex-wrap items-center justify-end gap-2 sm:gap-2.5 ml-auto">
                <button
                  type="button"
                  onClick={handleDownloadPNG}
                  onMouseEnter={() => sounds.hover()}
                  class="px-3.5 py-2.5 sm:px-4 sm:py-3 border-3 sm:border-4 rounded-xl sm:rounded-2xl font-mono font-black text-xs sm:text-sm shadow-brutal-lg hover:shadow-brutal-xl hover:-translate-y-0.5 transition-all active:scale-95"
                  style="background-color: var(--color-secondary, #FBF1E4); color: var(--color-text, #1E1714); border-color: var(--color-border, #1E1714);"
                  title="Save as 2x PNG image"
                >
                  SAVE PNG
                </button>
                <button
                  type="button"
                  onClick={handleDownloadText}
                  onMouseEnter={() => sounds.hover()}
                  class="px-3.5 py-2.5 sm:px-4 sm:py-3 border-3 sm:border-4 rounded-xl sm:rounded-2xl font-mono font-black text-xs sm:text-sm shadow-brutal-lg hover:shadow-brutal-xl hover:-translate-y-0.5 transition-all active:scale-95"
                  style="background-color: var(--color-secondary, #FBF1E4); color: var(--color-text, #1E1714); border-color: var(--color-border, #1E1714);"
                  title="Download plain .txt"
                >
                  SAVE TXT
                </button>
                <CopyMenu
                  plainText={content}
                  htmlContent={htmlContent}
                  grid={resolvedGrid}
                  filename={filename}
                  title={badge || filename}
                  openUp
                  glow={activeFx !== "none"}
                />
              </div>
            )}
          </div>
        )}

      <style>
        {`
        @keyframes blink {
          0%, 49% { opacity: 1; }
          50%, 100% { opacity: 0; }
        }
        .blinking-cursor {
          animation: blink 1s infinite;
        }
        .shadow-brutal {
          box-shadow: 4px 4px 0 var(--color-border, #1E1714);
        }
        .shadow-brutal-lg {
          box-shadow: 5px 5px 0 var(--color-border, #1E1714);
        }
        .shadow-brutal-xl {
          box-shadow: 7px 7px 0 var(--color-border, #1E1714);
        }
        .ascii-display {
          letter-spacing: 0;
          font-variant-ligatures: none;
        }
      `}
      </style>
    </div>
  );
}
