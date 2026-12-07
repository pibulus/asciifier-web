// ===================================================================
// MULTI-FORMAT COPY MENU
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
    format: "plain",
    title: "Plain Text",
    hint: "Raw characters, zero color markup",
    tag: "TXT",
  },
  {
    format: "html",
    title: "HTML Markup",
    hint: "Self-contained <pre> block for web or README",
    tag: "HTML",
  },
  {
    format: "png",
    title: "PNG Image",
    hint: "Crisp 2x CRT render straight to clipboard",
    tag: "PNG",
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
}: CopyMenuProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [copiedTag, setCopiedTag] = useState<string | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const resetTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (resetTimerRef.current) clearTimeout(resetTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!isOpen) return;

    const handlePointerDown = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsOpen(false);
    };

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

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

  const buttonClasses = compact
    ? "px-2.5 py-1.5 text-xs border-2 rounded-lg"
    : "px-4 py-2.5 sm:px-5 sm:py-3 text-xs sm:text-sm border-3 sm:border-4 rounded-xl sm:rounded-2xl shadow-brutal-lg hover:shadow-brutal-xl hover:-translate-y-0.5";

  const triggerClasses = compact
    ? "px-2 py-1.5 text-xs border-2 border-l-0 rounded-r-lg"
    : "px-3 py-2.5 sm:px-3.5 sm:py-3 text-xs sm:text-sm border-3 sm:border-4 border-l-0 rounded-r-xl sm:rounded-r-2xl shadow-brutal-lg hover:shadow-brutal-xl hover:-translate-y-0.5";

  const activeStyle = copiedTag
    ? "background-color: #4ADE80; color: #1E1714; border-color: var(--color-border, #1E1714);"
    : "background-color: var(--color-accent, #FF4FA3); color: #1E1714; border-color: var(--color-border, #1E1714);";

  return (
    <div class="relative inline-flex" ref={rootRef}>
      {/* Primary quick-copy button (Plain text) */}
      <button
        type="button"
        onClick={() => runCopy("plain", "COPIED")}
        onMouseEnter={() => sounds.hover()}
        class={`${buttonClasses} rounded-r-none font-mono font-black transition-all active:scale-95`}
        style={activeStyle}
        title="Copy plain text"
      >
        {copiedTag ? `✓ ${copiedTag}` : "COPY"}
      </button>

      {/* Split chevron to open multi-format menu */}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          sounds.click();
          setIsOpen((prev) => !prev);
        }}
        onMouseEnter={() => sounds.hover()}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        aria-label="Open multi-format copy menu"
        class={`${triggerClasses} font-mono font-black transition-all active:scale-95`}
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
          class={`absolute z-50 w-72 border-3 rounded-2xl shadow-brutal-lg overflow-hidden animate-dropdown-open ${
            align === "right" ? "right-0" : "left-0"
          } ${openUp ? "bottom-full mb-2" : "top-full mt-2"}`}
          style="background-color: var(--color-base-solid, #FFFEF7); border-color: var(--color-border, #1E1714);"
        >
          <div
            class="px-3.5 py-2 border-b-2 font-mono text-[10px] font-black uppercase tracking-wider flex items-center justify-between"
            style="background-color: var(--color-secondary, #FBF1E4); border-color: var(--color-border, #1E1714); color: var(--color-text, #1E1714);"
          >
            <span>Copy Format</span>
            <span class="opacity-60">6 modes</span>
          </div>
          <div class="p-1.5 space-y-1 max-h-80 overflow-y-auto house-scrollbar">
            {COPY_OPTIONS.map((opt) => (
              <button
                type="button"
                key={opt.format}
                role="menuitem"
                onClick={() => runCopy(opt.format, opt.tag)}
                onMouseEnter={() => sounds.hover()}
                class="w-full text-left px-3 py-2 rounded-xl transition-all hover:translate-x-0.5 flex items-start justify-between gap-2 group copy-menu-item"
                style="color: var(--color-text, #1E1714);"
              >
                <div class="min-w-0">
                  <div class="font-mono font-black text-xs sm:text-sm leading-tight">
                    {opt.title}
                  </div>
                  <div class="font-mono text-[10px] opacity-65 leading-snug mt-0.5">
                    {opt.hint}
                  </div>
                </div>
                <span
                  class="px-1.5 py-0.5 rounded-md border-2 font-mono text-[10px] font-black flex-shrink-0 mt-0.5"
                  style="background-color: var(--color-secondary, #FBF1E4); border-color: var(--color-border, #1E1714); color: var(--color-text, #1E1714);"
                >
                  {opt.tag}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
