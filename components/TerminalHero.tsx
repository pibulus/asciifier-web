// ===================================================================
// TERMINAL HERO - Signature ASCIIFIER CRT Splash & TUI Choice Menu
// ===================================================================
// Faithful to the iconic mockup: Doom FIGlet ASCIIFIER in peach->pink
// vertical gradient, "QUICK. FREE. NOSTALGIC.", clean terminal choice
// list (zero rounded button walls), inline sample links, and live
// "> drop a pic _ get glorious text art █" prompt.

import { useEffect, useMemo, useState } from "preact/hooks";
import { type AnsiArtGrid } from "../utils/ansi-engine.ts";
import { type CrtTheme, DOOM_HERO_LINES } from "../utils/crt-themes.ts";
import { DEMO_SAMPLES, type DemoSampleId } from "../utils/image-processor.ts";
import { sounds } from "../utils/sounds.ts";
import { type TteEffectId } from "../utils/tte-reveal.ts";
import { TuiFitArt } from "./TuiFitArt.tsx";

export type TerminalMode = "image" | "mirror" | "text" | "gallery" | "arcade";

interface TerminalHeroProps {
  theme: CrtTheme;
  tteEffect?: TteEffectId;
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
    key: "o",
    label: "drop pic",
    desc: "photo or clipboard -> ascii",
    mode: "pick",
  },
  {
    id: "mirror",
    key: "2",
    label: "scrying mirror",
    desc: "live webcam ascii feed",
    mode: "mirror",
  },
  {
    id: "text",
    key: "3",
    label: "text & ansi",
    desc: "42 figlet + bbs color fonts",
    mode: "text",
  },
  {
    id: "gallery",
    key: "4",
    label: "museum",
    desc: "curated bbs archive",
    mode: "gallery",
  },
  // {
  //   id: "arcade",
  //   key: "5",
  //   label: "arcade",
  //   desc: "snake · life · tetris",
  //   mode: "arcade",
  // },
];

export function TerminalHero({
  theme,
  tteEffect = "off",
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

  const heroGrid: AnsiArtGrid = useMemo(() => {
    const width = Math.max(...DOOM_HERO_LINES.map((l) => l.length));
    const cells = DOOM_HERO_LINES.map((line, r) => {
      const fg = theme.heroRowColors[r] ??
        theme.heroRowColors[theme.heroRowColors.length - 1] ?? "#FF6B9D";
      return Array.from(line.padEnd(width, " ")).map((char) => ({ char, fg }));
    });
    return {
      cells,
      plain: DOOM_HERO_LINES.join("\n"),
      width,
      height: DOOM_HERO_LINES.length,
      hasNativeColor: true,
    };
  }, [theme.heroRowColors]);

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

  const triggerItem = (item: typeof LAUNCH_ITEMS[number]) => {
    sounds.click();
    if (item.mode === "pick") onPickFile();
    else onSelectMode(item.mode);
  };

  return (
    <div class="flex-1 min-h-0 flex flex-col justify-between px-4 sm:px-8 md:px-12 py-4 sm:py-6 md:py-8 relative select-none overflow-y-auto custom-scrollbar">
      {/* Semantic single H1 for screen readers & SEO while visual art stays pure ASCII */}
      <h1 class="sr-only">
        ASCIIFIER — Quick, Free, Nostalgic ASCII Art Terminal
      </h1>

      {/* Center Stage: Doom Wordmark + Tagline + Classic Terminal Choice Menu */}
      <div class="flex-1 flex flex-col items-center justify-center gap-4 sm:gap-5 py-2">
        {/* Interactive Doom FIGlet Wordmark (Pixel-Exact Auto-Fit on Any Viewport) */}
        <button
          type="button"
          onClick={() => {
            sounds.powerChime();
            setSparkTick((t) => t + 1);
          }}
          aria-label="ASCIIFIER wordmark — pulse phosphor"
          class="group relative w-full max-w-3xl overflow-hidden focus-visible:outline-none py-0.5 transition-transform active:scale-[0.99] cursor-pointer"
        >
          <TuiFitArt
            plain={DOOM_HERO_LINES.join("\n")}
            grid={heroGrid}
            fitHeight={false}
            maxScale={1.32}
            baseFontPx={14}
            lineHeight={1.16}
            padTop={4}
            padBottom={4}
            padX={4}
            selectable={false}
            preClass={sparkTick > 0 ? "hero-pulse" : ""}
            measureKey="doom-hero"
            tteEffect={tteEffect}
            tteTrigger={`${theme.id}:${sparkTick}`}
            tteDurationMs={1450}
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
          </TuiFitArt>
        </button>

        {/* Exact Mockup Tagline */}
        <p
          class="font-mono font-bold text-center uppercase text-[11px] sm:text-sm md:text-base tracking-[0.26em] sm:tracking-[0.36em]"
          style="color: var(--crt-secondary, #FFB482); text-shadow: 0 0 14px var(--crt-bot-bar-glow, rgba(255, 180, 130, 0.45));"
        >
          QUICK.&nbsp;&nbsp;FREE.&nbsp;&nbsp;NOSTALGIC.
        </p>

        {/* Authentic Vertical Terminal Choice List (Zero Pill Soup) */}
        <div
          class="w-full max-w-md pt-1 font-mono"
          role="menu"
          aria-label="Terminal workspace modes"
        >
          <div class="flex flex-col gap-0.5">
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
                  class="w-full text-left px-2.5 py-1.5 min-h-[32px] rounded-[2px] flex items-center justify-between gap-3 text-xs sm:text-[13px] transition-colors"
                  style={isSelected
                    ? "background: var(--crt-accent, #FF6B9D); color: #0A0B0F;"
                    : "background: transparent; color: var(--crt-ink, #FFF7EE);"}
                >
                  <span class="flex items-center gap-2 min-w-0 font-bold">
                    <span class="w-2.5 shrink-0 font-black" aria-hidden="true">
                      {isSelected ? "▸" : " "}
                    </span>
                    <span
                      class={isSelected
                        ? "opacity-75 font-bold"
                        : "opacity-45 font-normal"}
                    >
                      [{item.key}]
                    </span>
                    <span class="lowercase tracking-wide">{item.label}</span>
                  </span>

                  <span
                    class={`text-[10px] sm:text-[11px] truncate ${
                      isSelected ? "opacity-80 font-bold" : "opacity-50"
                    }`}
                    style={isSelected
                      ? "color: #0A0B0F;"
                      : "color: var(--crt-ink-muted);"}
                  >
                    {item.desc}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Quiet Inline Demo Samples Line (Pure Terminal Text, Zero Boxes) */}
        <div
          class="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 font-mono text-[11px]"
          style="color: var(--crt-ink-muted);"
        >
          <span class="opacity-65">
            {isDragging ? "release image on glass" : "demo:"}
          </span>
          {!isDragging &&
            DEMO_SAMPLES.map((sample, idx) => (
              <span
                key={sample.id}
                class="inline-flex items-center gap-2"
              >
                <button
                  type="button"
                  onMouseEnter={() => sounds.hover()}
                  onClick={() => {
                    sounds.click();
                    onLoadSample(sample.id);
                  }}
                  title={`Render synthetic ${sample.hint} sample`}
                  class="tui-cmd px-1 py-0.5 rounded-[2px] font-bold lowercase hover:underline underline-offset-4"
                  style="color: var(--crt-cyan, #6EE7F9);"
                >
                  {sample.label.toLowerCase()}
                </button>
                {idx < DEMO_SAMPLES.length - 1 && (
                  <span class="opacity-30" aria-hidden="true">·</span>
                )}
              </span>
            ))}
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
            class="font-black hover:scale-110 transition-transform px-1 rounded-[2px]"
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
          class="hidden sm:inline-flex items-center gap-1.5 text-[11px] font-bold opacity-60 hover:opacity-100 transition-opacity"
          style="color: var(--crt-ink-muted);"
        >
          <span>⌘K /</span>
          <span>commands</span>
        </button>
      </div>
    </div>
  );
}
