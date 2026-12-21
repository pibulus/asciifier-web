// ===================================================================
// TUI PRIMITIVES - Authentic Terminal / Charm / BBS Building Blocks
// ===================================================================
// Pure monospace typographic controls: no rounded Web2 pill walls,
// no colored bubble badges. Bracketed commands, inverted phosphor
// selections, ANSI block swatches (▓█), and terminal choice pickers.

import { type ComponentChildren } from "preact";
import { useEffect, useRef, useState } from "preact/hooks";
import { sounds } from "../utils/sounds.ts";

interface DitherBarProps {
  variant: "top" | "bottom";
  label?: string;
  compact?: boolean;
}

/**
 * Signature ASCII halftone dither bar:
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
        class={`font-mono leading-none tracking-[-0.08em] shrink-0 ${
          compact ? "text-[11px]" : "text-xs sm:text-sm"
        }`}
        style={`color: ${colorVar}; text-shadow: 0 0 8px ${glowVar};`}
      >
        █▓▒░
      </span>

      <div
        class={`flex-1 relative overflow-hidden ${
          compact ? "h-[5px]" : "h-[8px] sm:h-[10px]"
        }`}
        style={`background-color: ${colorVar}; box-shadow: 0 0 10px ${glowVar};`}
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
        class={`font-mono leading-none tracking-[-0.08em] shrink-0 ${
          compact ? "text-[11px]" : "text-xs sm:text-sm"
        }`}
        style={`color: ${colorVar}; text-shadow: 0 0 8px ${glowVar};`}
      >
        ░▒▓█
      </span>
    </div>
  );
}

/** Subtle vertical terminal statusline separator */
export function TuiDivider({ className = "" }: { className?: string }) {
  return (
    <span
      class={`font-mono text-[11px] opacity-25 select-none px-0.5 ${className}`}
      style="color: var(--crt-ink-muted, #A99FB4);"
      aria-hidden="true"
    >
      │
    </span>
  );
}

interface TuiButtonProps {
  children: ComponentChildren;
  onClick?: (e: MouseEvent) => void;
  active?: boolean;
  tone?: "accent" | "secondary" | "cyan" | "ghost" | "danger";
  size?: "xs" | "sm" | "md";
  /** Terminal checkbox flag style: [×] label / [ ] label */
  led?: boolean;
  ledOn?: boolean;
  /** Optional hairline frame for standalone CTA actions */
  framed?: boolean;
  disabled?: boolean;
  title?: string;
  ariaLabel?: string;
  hotkey?: string;
  className?: string;
}

/**
 * Pure terminal command action.
 * Default state is borderless typographic monospace so toolbars read like
 * a real terminal statusline instead of a wall of HTML button boxes.
 */
export function TuiButton({
  children,
  onClick,
  active = false,
  tone = "ghost",
  size = "sm",
  led = false,
  ledOn = false,
  framed = false,
  disabled = false,
  title,
  ariaLabel,
  hotkey,
  className = "",
}: TuiButtonProps) {
  const sizeClass = size === "xs"
    ? "px-1.5 py-1 text-[11px] min-h-[28px]"
    : size === "md"
    ? "px-3 py-1.5 text-xs sm:text-sm min-h-[34px]"
    : "px-2 py-1 text-[11px] sm:text-xs min-h-[30px]";

  let style = "";
  if (active && !led) {
    const bg = tone === "secondary"
      ? "var(--crt-secondary, #FFB482)"
      : tone === "cyan"
      ? "var(--crt-cyan, #6EE7F9)"
      : "var(--crt-accent, #FF6B9D)";
    style = `background-color: ${bg}; color: #0A0B0F; border-color: ${bg};`;
  } else if (framed) {
    const fg = tone === "accent"
      ? "var(--crt-accent, #FF6B9D)"
      : tone === "secondary"
      ? "var(--crt-secondary, #FFB482)"
      : tone === "cyan"
      ? "var(--crt-cyan, #6EE7F9)"
      : tone === "danger"
      ? "#FF9C8F"
      : "var(--crt-ink, #FFF7EE)";
    const bc = tone === "ghost" ? "var(--crt-border-subtle)" : fg;
    style = `background-color: transparent; color: ${fg}; border-color: ${bc};`;
  } else {
    const fg = led
      ? ledOn ? "var(--crt-ink, #FFF7EE)" : "var(--crt-ink-muted, #A99FB4)"
      : tone === "accent"
      ? "var(--crt-accent, #FF6B9D)"
      : tone === "secondary"
      ? "var(--crt-secondary, #FFB482)"
      : tone === "cyan"
      ? "var(--crt-cyan, #6EE7F9)"
      : tone === "danger"
      ? "#FF9C8F"
      : "var(--crt-ink, #FFF7EE)";
    style =
      `background-color: transparent; color: ${fg}; border-color: transparent;`;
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
      class={`tui-cmd inline-flex items-center justify-center gap-1 rounded-[2px] border font-mono font-bold tracking-wide lowercase whitespace-nowrap select-none transition-colors active:opacity-80 disabled:opacity-35 disabled:cursor-not-allowed ${sizeClass} ${className}`}
      style={style}
    >
      {led && (
        <span
          class="font-black"
          style={ledOn
            ? "color: var(--crt-accent, #FF6B9D);"
            : "color: var(--crt-ink-muted, #A99FB4); opacity: 0.6;"}
          aria-hidden="true"
        >
          {ledOn ? "[×]" : "[ ]"}
        </span>
      )}
      {hotkey && (
        <span
          class="hidden sm:inline opacity-55 text-[10px]"
          aria-hidden="true"
        >
          [{hotkey.toLowerCase()}]
        </span>
      )}
      <span>{children}</span>
    </button>
  );
}

export interface TuiSelectOption<T extends string = string> {
  value: T;
  label: string;
  /** Optional 2-stop ANSI block preview [topColor, bottomColor] rendered as ▓█ */
  ansiColors?: [string, string];
  /** Optional right-aligned subtle tag */
  tag?: string;
}

interface TuiSelectProps<T extends string = string> {
  label: string;
  value: T;
  options: TuiSelectOption<T>[];
  onChange: (value: T) => void;
  align?: "left" | "right";
  openUp?: boolean;
  /** Show inline ◀ ▶ arrows to step without opening the menu */
  stepper?: boolean;
  /** Hide the `label:` prefix on narrow mobile screens when value/swatch is self-evident */
  hideLabelOnMobile?: boolean;
  menuTitle?: string;
  ariaLabel?: string;
  title?: string;
}

/**
 * Genuine terminal choice picker (`color: ▓█ sunset ▾`).
 * Collapses sprawling button/color-pill grids into a single inline
 * monospace selector with a crisp keyboard + touch terminal menu.
 */
export function TuiSelect<T extends string = string>({
  label,
  value,
  options,
  onChange,
  align = "left",
  openUp = false,
  stepper = false,
  hideLabelOnMobile = false,
  menuTitle,
  ariaLabel,
  title,
}: TuiSelectProps<T>) {
  const [isOpen, setIsOpen] = useState(false);
  const [focusIdx, setFocusIdx] = useState(0);
  const [menuMaxHeight, setMenuMaxHeight] = useState(280);
  const rootRef = useRef<HTMLDivElement>(null);

  const selectedIndex = Math.max(
    0,
    options.findIndex((opt) => opt.value === value),
  );
  const activeOption = options[selectedIndex] ?? options[0];

  useEffect(() => {
    if (!isOpen) return;

    if (rootRef.current) {
      const rect = rootRef.current.getBoundingClientRect();
      const headroom = openUp
        ? rect.top - 64
        : (globalThis.innerHeight || 700) - rect.bottom - 36;
      setMenuMaxHeight(Math.max(140, Math.min(300, Math.floor(headroom))));
    }

    const onPointerDown = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Tab") e.stopPropagation();
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        sounds.keyTick();
        setIsOpen(false);
      } else if (e.key === "ArrowDown" || e.key === "j") {
        e.preventDefault();
        e.stopPropagation();
        sounds.keyTick();
        setFocusIdx((i) => (i + 1) % options.length);
      } else if (e.key === "ArrowUp" || e.key === "k") {
        e.preventDefault();
        e.stopPropagation();
        sounds.keyTick();
        setFocusIdx((i) => (i - 1 + options.length) % options.length);
      } else if (e.key === "Enter") {
        e.preventDefault();
        e.stopPropagation();
        const chosen = options[focusIdx];
        if (chosen) {
          sounds.click();
          onChange(chosen.value);
          setIsOpen(false);
        }
      }
    };

    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown, true);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown, true);
    };
  }, [isOpen, focusIdx, options, onChange, openUp]);

  const step = (delta: number) => {
    if (options.length <= 1) return;
    sounds.click();
    const next = options[
      (selectedIndex + delta + options.length) % options.length
    ];
    if (next) onChange(next.value);
  };

  return (
    <div
      ref={rootRef}
      class="relative inline-flex items-center font-mono text-[11px] select-none"
    >
      {stepper && (
        <button
          type="button"
          onClick={() => step(-1)}
          onMouseEnter={() => sounds.hover()}
          aria-label={`Previous ${label}`}
          class="tui-cmd px-1 min-h-[28px] inline-flex items-center font-bold opacity-75 hover:opacity-100"
          style="color: var(--crt-secondary, #FFB482);"
        >
          ◀
        </button>
      )}

      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          sounds.click();
          setFocusIdx(selectedIndex);
          setIsOpen((prev) => !prev);
        }}
        onMouseEnter={() => sounds.hover()}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-label={ariaLabel || `Select ${label}`}
        title={title || `Choose ${label}`}
        class="tui-cmd inline-flex items-center gap-1 px-1.5 py-1 min-h-[28px] rounded-[2px] border-b transition-colors whitespace-nowrap"
        style={isOpen
          ? "background: var(--crt-accent, #FF6B9D); color: #0A0B0F; border-color: var(--crt-accent, #FF6B9D);"
          : "background: transparent; color: var(--crt-ink, #FFF7EE); border-color: var(--crt-border-subtle);"}
      >
        <span
          class={`${
            hideLabelOnMobile ? "hidden sm:inline" : "inline"
          } lowercase opacity-65 font-normal`}
          style={isOpen ? "color: #0A0B0F; opacity: 0.75;" : ""}
        >
          {label}:
        </span>

        {activeOption?.ansiColors && !isOpen && (
          <span class="tracking-[-0.1em] leading-none" aria-hidden="true">
            <span style={`color: ${activeOption.ansiColors[0]};`}>▓</span>
            <span style={`color: ${activeOption.ansiColors[1]};`}>█</span>
          </span>
        )}

        <span class="font-bold lowercase max-w-[110px] truncate">
          {activeOption?.label ?? value}
        </span>

        <span class="text-[9px] opacity-65" aria-hidden="true">
          {isOpen ? "▴" : "▾"}
        </span>
      </button>

      {stepper && (
        <button
          type="button"
          onClick={() => step(1)}
          onMouseEnter={() => sounds.hover()}
          aria-label={`Next ${label}`}
          class="tui-cmd px-1 min-h-[28px] inline-flex items-center font-bold opacity-75 hover:opacity-100"
          style="color: var(--crt-secondary, #FFB482);"
        >
          ▶
        </button>
      )}

      {isOpen && (
        <div
          role="listbox"
          aria-label={ariaLabel || label}
          class={`absolute z-[115] min-w-[168px] max-w-[230px] border rounded-[2px] overflow-hidden animate-dropdown-open ${
            align === "right" ? "right-0" : "left-0"
          } ${openUp ? "bottom-full mb-1.5" : "top-full mt-1.5"}`}
          style="background: var(--crt-screen-bg, #0A0B0F); border-color: var(--crt-accent, #FF6B9D); box-shadow: 0 10px 28px rgba(0, 0, 0, 0.8);"
        >
          <div
            class="px-2.5 py-1 border-b text-[10px] font-bold uppercase tracking-widest flex items-center justify-between"
            style="border-color: var(--crt-border-subtle); color: var(--crt-secondary, #FFB482); background: rgba(255,255,255,0.03);"
          >
            <span>── {menuTitle || label}</span>
            <span class="opacity-55">{options.length}</span>
          </div>

          <div
            class="p-1 space-y-0.5 overflow-y-auto custom-scrollbar"
            style={`max-height: ${menuMaxHeight}px;`}
          >
            {options.map((opt, idx) => {
              const isFocus = idx === focusIdx;
              const isSelected = opt.value === value;
              return (
                <button
                  type="button"
                  key={opt.value}
                  role="option"
                  aria-selected={isSelected}
                  onMouseEnter={() => {
                    setFocusIdx(idx);
                    sounds.hover();
                  }}
                  onClick={() => {
                    sounds.click();
                    onChange(opt.value);
                    setIsOpen(false);
                  }}
                  class="w-full text-left px-2 py-1.5 rounded-[2px] font-mono text-[11px] flex items-center justify-between gap-2 transition-colors"
                  style={isFocus
                    ? "background: var(--crt-accent, #FF6B9D); color: #0A0B0F;"
                    : isSelected
                    ? "background: rgba(255, 255, 255, 0.06); color: var(--crt-secondary, #FFB482);"
                    : "background: transparent; color: var(--crt-ink, #FFF7EE);"}
                >
                  <span class="flex items-center gap-1.5 min-w-0">
                    <span class="w-2.5 shrink-0 font-black" aria-hidden="true">
                      {isFocus ? "▸" : isSelected ? "·" : " "}
                    </span>
                    {opt.ansiColors && (
                      <span
                        class="inline-flex tracking-[-0.1em] leading-none shrink-0 px-0.5 rounded-[1px]"
                        style={isFocus
                          ? "background: #0A0B0F;"
                          : "background: transparent;"}
                        aria-hidden="true"
                      >
                        <span style={`color: ${opt.ansiColors[0]};`}>▓</span>
                        <span style={`color: ${opt.ansiColors[1]};`}>█</span>
                      </span>
                    )}
                    <span class="font-bold lowercase truncate">
                      {opt.label}
                    </span>
                  </span>
                  {opt.tag && (
                    <span
                      class={`text-[9px] uppercase shrink-0 ${
                        isFocus ? "opacity-80" : "opacity-50"
                      }`}
                    >
                      {opt.tag}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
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
 * Pure inline ASCII block meter slider:
 *   cols - [██████░░░░] + 88
 * Zero boxy borders; generous invisible touch targets for mobile & desktop.
 */
export function TuiAsciiSlider({
  label,
  value,
  min,
  max,
  step = 2,
  unit = "",
  blocks = 8,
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
    <div class="inline-flex items-center gap-0.5 font-mono text-[10px] sm:text-[11px] select-none shrink-0">
      <span
        class="lowercase opacity-65"
        style="color: var(--crt-ink-muted, #A99FB4);"
      >
        {label}:
      </span>

      <button
        type="button"
        onClick={() => nudge(-step * 2)}
        onMouseEnter={() => sounds.hover()}
        aria-label={`Decrease ${label}`}
        class="tui-cmd min-w-[20px] min-h-[28px] inline-flex items-center justify-center rounded-[2px] font-bold"
        style="color: var(--crt-secondary, #FFB482);"
      >
        −
      </button>

      <div class="relative inline-flex items-center py-1">
        <span
          class="tracking-[-0.06em] leading-none pointer-events-none"
          style="color: var(--crt-accent, #FF6B9D);"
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
        class="tui-cmd min-w-[20px] min-h-[28px] inline-flex items-center justify-center rounded-[2px] font-bold"
        style="color: var(--crt-secondary, #FFB482);"
      >
        +
      </button>

      <span
        class="font-bold min-w-[22px] text-right tabular-nums opacity-85"
        style="color: var(--crt-ink, #FFF7EE);"
      >
        {value}
        {unit}
      </span>
    </div>
  );
}
