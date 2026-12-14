// ===================================================================
// TERMINAL HERO - Signature ASCIIFIER CRT Splash & Interactive Menu
// ===================================================================
// Faithful to the iconic mockup: Doom FIGlet ASCIIFIER in peach->pink
// vertical gradient, "QUICK. FREE. NOSTALGIC.", interactive TUI mode
// launcher, and live "> drop a pic _ get glorious text art █" prompt.

import { useEffect, useState } from "preact/hooks";
import { type CrtTheme, DOOM_HERO_LINES } from "../utils/crt-themes.ts";
import { DEMO_SAMPLES, type DemoSampleId } from "../utils/image-processor.ts";
import { sounds } from "../utils/sounds.ts";

export type TerminalMode = "image" | "mirror" | "text" | "gallery" | "arcade";

interface TerminalHeroProps {
  theme: CrtTheme;
  isDragging: boolean;
  blocked?: boolean;
  onPickFile: () => void;
  onSelectMode: (mode: TerminalMode) => void;
  onLoadSample: (id: DemoSampleId) => void;
  onOpenPalette: () => void;
}

const LAUNCH_ITEMS: {
  id: string;
  key: string;
  label: string;
  desc: string;
  mode: TerminalMode | "pick";
}[] = [
  {
    id: "pick",
    key: "O",
    label: "DROP PIC",
    desc: "convert any photo, paste clipboard, or drop onto glass",
    mode: "pick",
  },
  {
    id: "mirror",
    key: "2",
    label: "SCRYING MIRROR",
    desc: "fill this entire CRT panel with live ASCII webcam feed",
    mode: "mirror",
  },
  {
    id: "text",
    key: "3",
    label: "TEXT & ANSI",
    desc: "42 FIGlet & TheDraw color fonts + 6-format copy studio",
    mode: "text",
  },
  {
    id: "gallery",
    key: "4",
    label: "MUSEUM",
    desc: "browse curated BBS classics & recolor with ANSI palettes",
    mode: "gallery",
  },
  {
    id: "arcade",
    key: "5",
    label: "ARCADE",
    desc: "play Snake, Conway's Game of Life, and ASCII Tetris",
    mode: "arcade",
  },
];

export function TerminalHero({
  theme,
  isDragging,
  blocked = false,
  onPickFile,
  onSelectMode,
  onLoadSample,
  onOpenPalette,
}: TerminalHeroProps) {
  const [focusIdx, setFocusIdx] = useState(0);
  const [hoveredRow, setHoveredRow] = useState<number | null>(null);
  const [sparkTick, setSparkTick] = useState(0);

  // Keyboard arrow navigation for the hero TUI menu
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

      if (e.key === "ArrowRight" || e.key === "ArrowDown" || e.key === "j") {
        e.preventDefault();
        sounds.keyTick();
        setFocusIdx((i) => (i + 1) % LAUNCH_ITEMS.length);
      } else if (
        e.key === "ArrowLeft" || e.key === "ArrowUp" || e.key === "k"
      ) {
        e.preventDefault();
        sounds.keyTick();
        setFocusIdx((i) => (i - 1 + LAUNCH_ITEMS.length) % LAUNCH_ITEMS.length);
      } else if (e.key === "Enter") {
        const item = LAUNCH_ITEMS[focusIdx];
        if (!item) return;
        e.preventDefault();
        sounds.click();
        if (item.mode === "pick") onPickFile();
        else onSelectMode(item.mode);
      } else if (e.key.toLowerCase() === "o") {
        e.preventDefault();
        sounds.click();
        onPickFile();
      }
    };

    globalThis.addEventListener("keydown", onKey);
    return () => globalThis.removeEventListener("keydown", onKey);
  }, [blocked, focusIdx, onPickFile, onSelectMode]);

  const activeItem = LAUNCH_ITEMS[focusIdx] ?? LAUNCH_ITEMS[0];

  const triggerItem = (item: typeof LAUNCH_ITEMS[number]) => {
    sounds.click();
    if (item.mode === "pick") onPickFile();
    else onSelectMode(item.mode);
  };

  return (
    <div
      class="flex-1 min-h-0 flex flex-col justify-between px-3 sm:px-8 md:px-12 py-4 sm:py-6 md:py-8 relative select-none"
      onClick={(e) => {
        // Clicking empty obsidian space triggers file picker only if directly on canvas backdrop
        if (e.target === e.currentTarget) {
          sounds.hover();
        }
      }}
    >
      {/* Semantic single H1 for screen readers & SEO while visual art stays pure ASCII */}
      <h1 class="sr-only">
        ASCIIFIER — Quick, Free, Nostalgic ASCII Art Terminal
      </h1>

      {/* Center Stage: Iconic Doom ASCIIFIER Wordmark + Tagline + Interactive TUI Launcher */}
      <div class="flex-1 flex flex-col items-center justify-center gap-4 sm:gap-6 md:gap-7 py-2">
        {/* Interactive Doom FIGlet Wordmark */}
        <button
          type="button"
          onClick={() => {
            sounds.powerChime();
            setSparkTick((t) => t + 1);
          }}
          aria-label="ASCIIFIER wordmark — pulse phosphor"
          class="group relative max-w-full overflow-hidden focus-visible:outline-none focus-visible:ring-2 rounded-lg px-2 py-1 transition-transform active:scale-[0.99] cursor-pointer"
          style="--tw-ring-color: var(--crt-accent);"
        >
          <pre
            key={sparkTick}
            aria-hidden="true"
            class={`ascii-display font-mono font-bold text-center leading-[1.15] sm:leading-[1.18] ${
              sparkTick > 0 ? "hero-pulse" : ""
            }`}
            style="font-size: clamp(0.49rem, 1.54vw, 1.18rem);"
          >
            {DOOM_HERO_LINES.map((line, rowIdx) => {
              const rowColor = theme.heroRowColors[rowIdx] ??
                theme.heroRowColors[theme.heroRowColors.length - 1];
              const isRowHot = hoveredRow === rowIdx;
              return (
                <span
                  key={rowIdx}
                  onMouseEnter={() => setHoveredRow(rowIdx)}
                  onMouseLeave={() => setHoveredRow(null)}
                  class="block transition-all duration-150"
                  style={`color: ${rowColor}; text-shadow: 0 0 ${
                    isRowHot ? "18px" : "10px"
                  } ${rowColor}88, 0 0 2px ${rowColor}aa; ${
                    isRowHot ? "filter: brightness(1.18);" : ""
                  }`}
                >
                  {line}
                </span>
              );
            })}
          </pre>
        </button>

        {/* Exact Mockup Tagline */}
        <p
          class="font-mono font-bold text-center uppercase text-[11px] sm:text-sm md:text-base tracking-[0.28em] sm:tracking-[0.36em]"
          style="color: var(--crt-secondary, #FFB482); text-shadow: 0 0 14px var(--crt-bot-bar-glow, rgba(255, 180, 130, 0.45));"
        >
          QUICK.&nbsp;&nbsp;FREE.&nbsp;&nbsp;NOSTALGIC.
        </p>

        {/* Charm / Bubbletea Interactive Mode Launcher */}
        <div class="w-full max-w-4xl flex flex-col items-center gap-3 pt-1 sm:pt-2">
          <div
            class="flex flex-wrap items-center justify-center gap-1.5 sm:gap-2"
            role="menu"
            aria-label="Terminal workspace modes"
          >
            {LAUNCH_ITEMS.map((item, idx) => {
              const isSelected = idx === focusIdx;
              return (
                <button
                  type="button"
                  key={item.id}
                  role="menuitem"
                  onMouseEnter={() => {
                    if (focusIdx !== idx) {
                      setFocusIdx(idx);
                      sounds.hover();
                    }
                  }}
                  onFocus={() => setFocusIdx(idx)}
                  onClick={() => triggerItem(item)}
                  class="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-lg border font-mono text-[11px] sm:text-xs font-black tracking-wider uppercase whitespace-nowrap transition-all active:scale-95"
                  style={isSelected
                    ? "background: var(--crt-accent, #FF6B9D); color: #0A0B0F; border-color: var(--crt-accent, #FF6B9D); box-shadow: 0 0 18px var(--crt-top-bar-glow);"
                    : "background: rgba(255, 255, 255, 0.03); color: var(--crt-ink, #FFF7EE); border-color: var(--crt-border-subtle);"}
                >
                  <span
                    class="w-2.5 text-center"
                    aria-hidden="true"
                  >
                    {isSelected ? "▸" : " "}
                  </span>
                  <span class="opacity-70 text-[10px]">[{item.key}]</span>
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>

          {/* Live single-line description for currently hovered/focused TUI item */}
          <div
            class="font-mono text-[11px] sm:text-xs text-center min-h-[1.25rem] transition-opacity"
            style="color: var(--crt-ink-muted, #A99FB4);"
          >
            <span style="color: var(--crt-secondary, #FFB482);">∴</span>{" "}
            {isDragging
              ? "release image anywhere on screen to render ASCII"
              : activeItem.desc}
          </div>

          {/* Instant 1-Click Sample Images Row (try Image->ASCII immediately) */}
          <div class="flex flex-wrap items-center justify-center gap-1.5 pt-0.5 font-mono text-[10px] sm:text-[11px]">
            <span
              class="uppercase tracking-wider opacity-60 mr-1"
              style="color: var(--crt-ink-muted);"
            >
              instant demo:
            </span>
            {DEMO_SAMPLES.map((sample) => (
              <button
                type="button"
                key={sample.id}
                onMouseEnter={() => sounds.hover()}
                onClick={() => {
                  sounds.click();
                  onLoadSample(sample.id);
                }}
                title={`Render synthetic ${sample.hint} sample`}
                class="px-2 py-0.5 rounded border font-bold tracking-wider uppercase transition-all hover:bg-white/10 active:scale-95"
                style="border-color: var(--crt-border-subtle); color: var(--crt-cyan, #6EE7F9);"
              >
                {sample.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Exact Bottom Signature Prompt Line (Interactive!) */}
      <div class="pt-2 sm:pt-3 flex flex-wrap items-center justify-between gap-2 font-mono text-xs sm:text-sm md:text-base">
        <div class="flex flex-wrap items-center gap-x-1.5 gap-y-1">
          <button
            type="button"
            onClick={() => {
              sounds.click();
              onOpenPalette();
            }}
            onMouseEnter={() => sounds.hover()}
            title="Open terminal command palette (⌘K or /)"
            class="font-black hover:scale-110 transition-transform px-1 rounded"
            style="color: var(--crt-accent, #FF6B9D); text-shadow: 0 0 10px var(--crt-top-bar-glow);"
          >
            &gt;
          </button>

          <button
            type="button"
            onClick={() => {
              sounds.click();
              onPickFile();
            }}
            onMouseEnter={() => sounds.hover()}
            class="hover:underline underline-offset-4 transition-all text-left font-bold"
            style="color: var(--crt-accent, #FF6B9D); text-shadow: 0 0 10px var(--crt-top-bar-glow);"
          >
            drop a pic
          </button>

          <span
            class="opacity-70 font-bold"
            style="color: var(--crt-accent, #FF6B9D);"
            aria-hidden="true"
          >
            _
          </span>

          <button
            type="button"
            onClick={() => {
              sounds.click();
              onSelectMode("text");
            }}
            onMouseEnter={() => sounds.hover()}
            class="hover:underline underline-offset-4 transition-all text-left font-bold"
            style="color: var(--crt-accent, #FF6B9D); text-shadow: 0 0 10px var(--crt-top-bar-glow);"
          >
            get glorious text art
          </button>

          <button
            type="button"
            onClick={() => {
              sounds.click();
              onOpenPalette();
            }}
            aria-label="Open command prompt"
            title="Open command palette (⌘K or /)"
            class="inline-block w-[0.65em] h-[1.15em] align-middle blinking-cursor ml-0.5 cursor-pointer"
            style="background-color: var(--crt-accent, #FF6B9D); box-shadow: 0 0 12px var(--crt-top-bar-glow);"
          />
        </div>

        <button
          type="button"
          onClick={() => {
            sounds.click();
            onOpenPalette();
          }}
          onMouseEnter={() => sounds.hover()}
          class="hidden sm:inline-flex items-center gap-1.5 text-[11px] font-bold opacity-65 hover:opacity-100 transition-opacity"
          style="color: var(--crt-ink-muted);"
        >
          <span>⌘K /</span>
          <span>commands</span>
        </button>
      </div>
    </div>
  );
}
