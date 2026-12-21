// ===================================================================
// MULTI-FORMAT COPY MENU (Terminal-Native + Legacy Brutal Support)
// ===================================================================
// One-click split copy menu supporting Plain Text, HTML, PNG Image,
// Discord Colored ANSI (```ansi), Bash Script (echo -e), and Python.

import { useEffect, useRef, useState } from "preact/hooks";
import { type AnsiArtGrid } from "../utils/ansi-engine.ts";
import { type CopyFormat, copyFormatted } from "../utils/exportUtils.ts";
import { sounds } from "../utils/sounds.ts";
import { showToast } from "./Toast.tsx";

interface CopyOption {
  format: CopyFormat;
  title: string;
  hint: string;
  tag: string;
}

const COPY_OPTIONS: CopyOption[] = [
  {
    format: "smart",
    title: "Gmail & Rich Apps",
    hint: "Monospace colored card in Gmail/Notes; raw ASCII in code",
    tag: "MAIL",
  },
  {
    format: "email-light",
    title: "Email (Ink on White)",
    hint: "Clean dark monospace ink, space-locked for Gmail",
    tag: "INK",
  },
  {
    format: "plain",
    title: "Plain Text Only",
    hint: "Raw ASCII characters, zero formatting",
    tag: "TXT",
  },
  {
    format: "png",
    title: "PNG Image",
    hint: "Crisp 2x CRT image — zero breakage anywhere",
    tag: "PNG",
  },
  {
    format: "html",
    title: "HTML Code",
    hint: "Self-contained <pre> markup for web or README",
    tag: "HTML",
  },
  {
    format: "discord",
    title: "Discord Colored ANSI",
    hint: "Wrapped in ```ansi code block (2,000 char cap)",
    tag: "ANSI",
  },
  {
    format: "bash",
    title: "Bash Script",
    hint: "Truecolor echo -e terminal banner",
    tag: "SH",
  },
  {
    format: "python",
    title: "Python Script",
    hint: "Truecolor print() banner ready to run",
    tag: "PY",
  },
];

interface CopyMenuProps {
  plainText: string;
  htmlContent?: string;
  grid?: AnsiArtGrid | null;
  filename?: string;
  title?: string;
  compact?: boolean;
  align?: "left" | "right";
  openUp?: boolean;
  glow?: boolean;
  variant?: "terminal" | "brutal";
}

export function CopyMenu({
  plainText,
  htmlContent,
  grid,
  filename = "ascii-art",
  title = "ASCIIFIER Art",
  compact = false,
  align = "right",
  openUp = false,
  glow = true,
  variant = "terminal",
}: CopyMenuProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [copiedTag, setCopiedTag] = useState<string | null>(null);
  const [focusIdx, setFocusIdx] = useState(0);
  const [menuMaxHeight, setMenuMaxHeight] = useState(380);
  const rootRef = useRef<HTMLDivElement>(null);
  const resetTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const runCopyRef = useRef<(format: CopyFormat, tag: string) => void>(
    () => {},
  );

  useEffect(() => {
    return () => {
      if (resetTimerRef.current) clearTimeout(resetTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!isOpen) return;

    // Dynamically clamp dropdown height to remaining headroom inside the CRT panel
    if (rootRef.current) {
      const rect = rootRef.current.getBoundingClientRect();
      const headroom = openUp
        ? rect.top - 72
        : (globalThis.innerHeight || 700) - rect.bottom - 32;
      setMenuMaxHeight(Math.max(150, Math.min(380, Math.floor(headroom))));
    }

    const handlePointerDown = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Tab") event.stopPropagation();
      if (event.key === "Escape") {
        event.preventDefault();
        setIsOpen(false);
      } else if (event.key === "ArrowDown") {
        event.preventDefault();
        setFocusIdx((i) => (i + 1) % COPY_OPTIONS.length);
      } else if (event.key === "ArrowUp") {
        event.preventDefault();
        setFocusIdx(
          (i) => (i - 1 + COPY_OPTIONS.length) % COPY_OPTIONS.length,
        );
      } else if (event.key === "Enter") {
        event.preventDefault();
        const opt = COPY_OPTIONS[focusIdx];
        if (opt) runCopyRef.current(opt.format, opt.tag);
      }
    };

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown, true);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown, true);
    };
  }, [isOpen, focusIdx, openUp]);

  const runCopy = async (format: CopyFormat, tag: string) => {
    setIsOpen(false);
    const res = await copyFormatted(format, plainText, {
      htmlContent,
      grid,
      filename,
      title,
      glow,
    });
    if (res.ok) {
      setCopiedTag(tag);
      showToast(res.label, res.warning ? "info" : "success");
      if (resetTimerRef.current) clearTimeout(resetTimerRef.current);
      resetTimerRef.current = globalThis.setTimeout(
        () => setCopiedTag(null),
        1800,
      );
    } else {
      showToast(res.label, "error");
    }
  };
  runCopyRef.current = runCopy;

  const isTerminal = variant === "terminal";

  const buttonClasses = isTerminal
    ? compact
      ? "px-2 py-1 text-[11px] min-h-[28px] border rounded-l-[2px]"
      : "px-2.5 py-1 text-[11px] sm:text-xs min-h-[30px] border rounded-l-[2px]"
    : compact
    ? "px-2.5 py-1.5 text-xs border-2 rounded-l-lg"
    : "px-4 py-2.5 sm:px-5 sm:py-3 text-xs sm:text-sm border-3 sm:border-4 rounded-l-xl sm:rounded-l-2xl shadow-brutal-lg hover:shadow-brutal-xl hover:-translate-y-0.5";

  const triggerClasses = isTerminal
    ? compact
      ? "px-1.5 py-1 text-[11px] min-h-[28px] border border-l-0 rounded-r-[2px]"
      : "px-2 py-1 text-[11px] sm:text-xs min-h-[30px] border border-l-0 rounded-r-[2px]"
    : compact
    ? "px-2 py-1.5 text-xs border-2 border-l-0 rounded-r-lg"
    : "px-3 py-2.5 sm:px-3.5 sm:py-3 text-xs sm:text-sm border-3 sm:border-4 border-l-0 rounded-r-xl sm:rounded-r-2xl shadow-brutal-lg hover:shadow-brutal-xl hover:-translate-y-0.5";

  const activeStyle = isTerminal
    ? copiedTag
      ? "background-color: #2BFF88; color: #0A0B0F; border-color: #2BFF88;"
      : "background-color: var(--crt-accent, #FF6B9D); color: #0A0B0F; border-color: var(--crt-accent, #FF6B9D);"
    : copiedTag
    ? "background-color: #4ADE80; color: #1E1714; border-color: var(--color-border, #1E1714);"
    : "background-color: var(--color-accent, #FF4FA3); color: #1E1714; border-color: var(--color-border, #1E1714);";

  return (
    <div class="relative inline-flex" ref={rootRef}>
      <button
        type="button"
        onClick={() => runCopy("smart", "COPIED")}
        onMouseEnter={() => sounds.hover()}
        class={`${buttonClasses} font-mono font-black tracking-wide transition-opacity active:opacity-80`}
        style={activeStyle}
        title="Smart copy: monospace-safe for Gmail & Notes, raw ASCII in code"
      >
        {copiedTag ? `✓ ${copiedTag}` : "COPY"}
      </button>

      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          sounds.click();
          setFocusIdx(0);
          setIsOpen((prev) => !prev);
        }}
        onMouseEnter={() => sounds.hover()}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        aria-label="Open multi-format copy menu"
        class={`${triggerClasses} font-mono font-black transition-opacity active:opacity-80`}
        style={activeStyle}
        title="Copy as Plain, HTML, PNG, Discord ANSI, Bash, or Python"
      >
        <span
          class="inline-block transition-transform"
          style={`transform: rotate(${isOpen ? "180deg" : "0deg"});`}
        >
          ▾
        </span>
      </button>

      {isOpen && (
        <div
          role="menu"
          class={`absolute z-[115] w-64 sm:w-72 border rounded-[2px] overflow-hidden animate-dropdown-open ${
            align === "right" ? "right-0" : "left-0"
          } ${openUp ? "bottom-full mb-1.5" : "top-full mt-1.5"}`}
          style={isTerminal
            ? "background-color: var(--crt-screen-bg, #0A0B0F); border-color: var(--crt-accent, #FF6B9D); box-shadow: 0 10px 28px rgba(0, 0, 0, 0.8);"
            : "background-color: var(--color-base-solid, #FFFEF7); border-color: var(--color-border, #1E1714);"}
        >
          <div
            class="px-2.5 py-1.5 border-b font-mono text-[10px] font-bold uppercase tracking-widest flex items-center justify-between"
            style={isTerminal
              ? "background-color: rgba(255, 255, 255, 0.03); border-color: var(--crt-border-subtle); color: var(--crt-secondary, #FFB482);"
              : "background-color: var(--color-secondary, #FBF1E4); border-color: var(--color-border, #1E1714); color: var(--color-text, #1E1714);"}
          >
            <span>── EXPORT</span>
            <span class="opacity-55">{COPY_OPTIONS.length}</span>
          </div>
          <div
            class="p-1 space-y-0.5 overflow-y-auto custom-scrollbar"
            style={`max-height: ${menuMaxHeight}px;`}
          >
            {COPY_OPTIONS.map((opt, idx) => {
              const isFocus = idx === focusIdx;
              return (
                <button
                  type="button"
                  key={opt.format}
                  role="menuitem"
                  onClick={() => runCopy(opt.format, opt.tag)}
                  onMouseEnter={() => {
                    setFocusIdx(idx);
                    sounds.hover();
                  }}
                  class="w-full text-left px-2 py-1.5 rounded-[2px] transition-colors flex items-start justify-between gap-2"
                  style={isTerminal
                    ? isFocus
                      ? "background-color: var(--crt-accent, #FF6B9D); color: #0A0B0F;"
                      : "background-color: transparent; color: var(--crt-ink, #FFF7EE);"
                    : "color: var(--color-text, #1E1714);"}
                >
                  <div class="min-w-0 flex items-start gap-1.5">
                    {isTerminal && (
                      <span
                        class="font-mono font-black text-xs mt-0.5 w-2.5 shrink-0"
                        aria-hidden="true"
                      >
                        {isFocus ? "▸" : " "}
                      </span>
                    )}
                    <div class="min-w-0">
                      <div class="font-mono font-bold text-xs leading-tight">
                        {opt.title}
                      </div>
                      <div
                        class={`font-mono text-[10px] leading-snug mt-0.5 ${
                          isFocus && isTerminal ? "opacity-80" : "opacity-55"
                        }`}
                      >
                        {opt.hint}
                      </div>
                    </div>
                  </div>
                  <span
                    class="font-mono text-[10px] font-bold shrink-0 mt-0.5"
                    style={isTerminal
                      ? isFocus
                        ? "color: #0A0B0F;"
                        : "color: var(--crt-secondary, #FFB482);"
                      : "color: var(--color-text, #1E1714);"}
                  >
                    [{opt.tag}]
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
