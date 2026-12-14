// ===================================================================
// TUI PRIMITIVES - Charm / Lipgloss / Hexbloop CRT Building Blocks
// ===================================================================
// Shared mouse + keyboard reactive terminal UI atoms that live
// inside the unified obsidian CRT panel.

import { type ComponentChildren } from "preact";
import { sounds } from "../utils/sounds.ts";

interface DitherBarProps {
  variant: "top" | "bottom";
  label?: string;
  compact?: boolean;
}

/**
 * Signature ASCII halftone dither bar from the ASCIIFIER mockup:
 *   █▓▒░  ████████████████████████████████  ░▒▓█
 */
export function DitherBar({ variant, label, compact = false }: DitherBarProps) {
  const colorVar = variant === "top"
    ? "var(--crt-top-bar, #FF6B9D)"
    : "var(--crt-bot-bar, #FFB482)";
  const glowVar = variant === "top"
    ? "var(--crt-top-bar-glow, rgba(255, 107, 157, 0.5))"
    : "var(--crt-bot-bar-glow, rgba(255, 180, 130, 0.48))";

  return (
    <div
      class={`flex items-center gap-2 sm:gap-3 select-none w-full ${
        compact ? "py-0.5" : "py-1"
      }`}
      aria-hidden="true"
    >
      <span
        class="font-mono leading-none tracking-[-0.08em] text-xs sm:text-sm shrink-0"
        style={`color: ${colorVar}; text-shadow: 0 0 8px ${glowVar};`}
      >
        █▓▒░
      </span>

      <div
        class={`flex-1 relative overflow-hidden ${
          compact ? "h-[7px]" : "h-[9px] sm:h-[11px]"
        }`}
        style={`background-color: ${colorVar}; box-shadow: 0 0 12px ${glowVar};`}
      >
        {label && (
          <span
            class="absolute inset-y-0 left-3 px-1.5 font-mono text-[9px] font-black uppercase tracking-widest flex items-center"
            style="background: var(--crt-screen-bg, #0A0B0F); color: var(--crt-ink, #FFF7EE);"
          >
            {label}
          </span>
        )}
      </div>

      <span
        class="font-mono leading-none tracking-[-0.08em] text-xs sm:text-sm shrink-0"
        style={`color: ${colorVar}; text-shadow: 0 0 8px ${glowVar};`}
      >
        ░▒▓█
      </span>
    </div>
  );
}

interface TuiButtonProps {
  children: ComponentChildren;
  onClick?: (e: MouseEvent) => void;
  active?: boolean;
  tone?: "accent" | "secondary" | "cyan" | "ghost" | "danger";
  size?: "xs" | "sm" | "md";
  led?: boolean;
  ledOn?: boolean;
  disabled?: boolean;
  title?: string;
  ariaLabel?: string;
  hotkey?: string;
  className?: string;
}

export function TuiButton({
  children,
  onClick,
  active = false,
  tone = "ghost",
  size = "sm",
  led = false,
  ledOn = false,
  disabled = false,
  title,
  ariaLabel,
  hotkey,
  className = "",
}: TuiButtonProps) {
  const sizeClass = size === "xs"
    ? "px-2 py-1 text-[10px] sm:text-[11px] min-h-[28px]"
    : size === "md"
    ? "px-3.5 py-2 text-xs sm:text-sm min-h-[38px]"
    : "px-2.5 py-1.5 text-[11px] sm:text-xs min-h-[32px]";

  let style = "";
  if (active) {
    const bg = tone === "secondary"
      ? "var(--crt-secondary, #FFB482)"
      : tone === "cyan"
      ? "var(--crt-cyan, #6EE7F9)"
      : "var(--crt-accent, #FF6B9D)";
    style =
      `background-color: ${bg}; color: #0A0B0F; border-color: ${bg}; box-shadow: 0 0 14px var(--crt-accent-soft, rgba(255, 107, 157, 0.35));`;
  } else if (tone === "accent") {
    style =
      "background-color: rgba(255, 107, 157, 0.14); color: var(--crt-accent, #FF6B9D); border-color: var(--crt-accent, #FF6B9D);";
  } else if (tone === "secondary") {
    style =
      "background-color: rgba(255, 180, 130, 0.14); color: var(--crt-secondary, #FFB482); border-color: var(--crt-secondary, #FFB482);";
  } else if (tone === "cyan") {
    style =
      "background-color: rgba(110, 231, 249, 0.12); color: var(--crt-cyan, #6EE7F9); border-color: rgba(110, 231, 249, 0.55);";
  } else if (tone === "danger") {
    style =
      "background-color: rgba(255, 123, 107, 0.15); color: #FF9C8F; border-color: rgba(255, 123, 107, 0.55);";
  } else {
    style =
      "background-color: rgba(255, 255, 255, 0.03); color: var(--crt-ink, #FFF7EE); border-color: var(--crt-border-subtle, rgba(255, 180, 130, 0.24));";
  }

  return (
    <button
      type="button"
      disabled={disabled}
      onClick={(e) => {
        if (disabled) return;
        sounds.click();
        onClick?.(e);
      }}
      onMouseEnter={() => {
        if (!disabled) sounds.hover();
      }}
      title={title}
      aria-label={ariaLabel}
      aria-pressed={led ? ledOn : active ? true : undefined}
      class={`tui-btn inline-flex items-center justify-center gap-1.5 rounded-md border font-mono font-bold tracking-wide uppercase whitespace-nowrap select-none transition-all active:scale-[0.97] disabled:opacity-40 disabled:cursor-not-allowed ${sizeClass} ${className}`}
      style={style}
    >
      {led && (
        <span
          class="w-1.5 h-1.5 rounded-full shrink-0 transition-all"
          style={ledOn
            ? "background-color: var(--crt-accent, #FF6B9D); box-shadow: 0 0 7px var(--crt-accent, #FF6B9D);"
            : "background-color: rgba(255, 247, 238, 0.25);"}
          aria-hidden="true"
        />
      )}
      {hotkey && (
        <span class="opacity-65 text-[9px] sm:text-[10px]" aria-hidden="true">
          [{hotkey}]
        </span>
      )}
      <span>{children}</span>
    </button>
  );
}

interface TuiAsciiSliderProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  blocks?: number;
  onChange: (value: number) => void;
  ariaLabel?: string;
}

/**
 * Charm/sysx-inspired ASCII block meter slider:
 *   COLS  [██████░░░░]  80
 * Fully clickable/draggable via accessible native range overlay + [-]/[+] nudges.
 */
export function TuiAsciiSlider({
  label,
  value,
  min,
  max,
  step = 2,
  unit = "",
  blocks = 12,
  onChange,
  ariaLabel,
}: TuiAsciiSliderProps) {
  const pct = Math.max(0, Math.min(1, (value - min) / Math.max(1, max - min)));
  const filled = Math.round(pct * blocks);
  const bar = "█".repeat(filled) + "░".repeat(Math.max(0, blocks - filled));

  const nudge = (delta: number) => {
    const next = Math.max(min, Math.min(max, value + delta));
    if (next !== value) {
      sounds.slide(next);
      onChange(next);
    }
  };

  return (
    <div class="inline-flex items-center gap-1.5 font-mono text-[11px] sm:text-xs select-none">
      <span
        class="uppercase font-bold tracking-wider opacity-75"
        style="color: var(--crt-ink-muted, #A99FB4);"
      >
        {label}
      </span>

      <button
        type="button"
        onClick={() => nudge(-step * 2)}
        onMouseEnter={() => sounds.hover()}
        aria-label={`Decrease ${label}`}
        class="min-w-[30px] min-h-[30px] inline-flex items-center justify-center rounded border font-bold transition-colors hover:bg-white/10 active:scale-95"
        style="border-color: var(--crt-border-subtle); color: var(--crt-secondary, #FFB482);"
      >
        -
      </button>

      <div
        class="relative inline-flex items-center px-1.5 py-0.5 rounded border bg-black/50"
        style="border-color: var(--crt-border-subtle);"
      >
        <span
          class="tracking-[-0.04em] leading-none pointer-events-none"
          style="color: var(--crt-accent, #FF6B9D); text-shadow: 0 0 8px var(--crt-top-bar-glow);"
          aria-hidden="true"
        >
          [{bar}]
        </span>
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          aria-label={ariaLabel || label}
          onInput={(e) => {
            const v = parseInt((e.target as HTMLInputElement).value, 10);
            if (!Number.isNaN(v)) {
              if (Math.random() < 0.25) sounds.slide(v);
              onChange(v);
            }
          }}
          class="absolute inset-0 w-full h-full opacity-0 cursor-ew-resize"
        />
      </div>

      <button
        type="button"
        onClick={() => nudge(step * 2)}
        onMouseEnter={() => sounds.hover()}
        aria-label={`Increase ${label}`}
        class="min-w-[30px] min-h-[30px] inline-flex items-center justify-center rounded border font-bold transition-colors hover:bg-white/10 active:scale-95"
        style="border-color: var(--crt-border-subtle); color: var(--crt-secondary, #FFB482);"
      >
        +
      </button>

      <span
        class="font-black min-w-[34px] text-right tabular-nums"
        style="color: var(--crt-ink, #FFF7EE);"
      >
        {value}
        {unit}
      </span>
    </div>
  );
}
