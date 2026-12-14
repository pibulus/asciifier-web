// ===================================================================
// TUI COMMAND PALETTE - Fuzzy Keyboard + Mouse Launcher (Cmd+K / /)
// ===================================================================
// Inspired by Charm / Bubbletea sysx/palette.go.

import { useEffect, useMemo, useRef, useState } from "preact/hooks";
import { sounds } from "../utils/sounds.ts";

export interface PaletteCommand {
  id: string;
  label: string;
  group: "MODE" | "ACTION" | "CHASSIS" | "DISPLAY" | "LORE";
  hint?: string;
  shortcut?: string;
  keywords?: string;
  run: () => void;
}

/**
 * Simple fuzzy matcher inspired by sysx: scores contiguous substring & early matches.
 */
export function scoreFuzzyCommand(
  query: string,
  command: Pick<PaletteCommand, "label" | "group" | "hint" | "keywords">,
): number {
  const q = query.trim().toLowerCase();
  if (!q) return 1;
  const hay = `${command.label} ${command.group} ${command.hint ?? ""} ${
    command.keywords ?? ""
  }`.toLowerCase();

  const exactIdx = hay.indexOf(q);
  if (exactIdx !== -1) {
    return 100 - Math.min(exactIdx, 40) + (exactIdx === 0 ? 25 : 0);
  }

  let qi = 0;
  let score = 0;
  let lastMatch = -2;
  for (let i = 0; i < hay.length && qi < q.length; i++) {
    if (hay[i] === q[qi]) {
      score += lastMatch === i - 1 ? 6 : 2;
      if (i < 8) score += 2;
      lastMatch = i;
      qi++;
    }
  }
  return qi === q.length ? score : 0;
}

interface TuiCommandPaletteProps {
  open: boolean;
  initialQuery?: string;
  commands: PaletteCommand[];
  onClose: () => void;
}

export function TuiCommandPalette({
  open,
  initialQuery = "",
  commands,
  onClose,
}: TuiCommandPaletteProps) {
  const [query, setQuery] = useState(initialQuery);
  const [selectedIdx, setSelectedIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setQuery(initialQuery);
      setSelectedIdx(0);
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  }, [open, initialQuery]);

  const filtered = useMemo(() => {
    if (!query.trim()) return commands;
    return commands
      .map((cmd) => ({ cmd, score: scoreFuzzyCommand(query, cmd) }))
      .filter((entry) => entry.score > 0)
      .sort((a, b) => b.score - a.score)
      .map((entry) => entry.cmd);
  }, [commands, query]);

  useEffect(() => {
    setSelectedIdx((idx) =>
      filtered.length === 0 ? 0 : Math.min(idx, filtered.length - 1)
    );
  }, [filtered.length]);

  if (!open) return null;

  const execute = (cmd: PaletteCommand) => {
    sounds.click();
    onClose();
    cmd.run();
  };

  const handleKeyDown = (e: KeyboardEvent) => {
    if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      sounds.keyTick();
      onClose();
      return;
    }
    if (e.key === "ArrowDown" || (e.ctrlKey && e.key === "n")) {
      e.preventDefault();
      if (filtered.length > 0) {
        sounds.keyTick();
        setSelectedIdx((i) => (i + 1) % filtered.length);
      }
      return;
    }
    if (e.key === "ArrowUp" || (e.ctrlKey && e.key === "p")) {
      e.preventDefault();
      if (filtered.length > 0) {
        sounds.keyTick();
        setSelectedIdx((i) => (i - 1 + filtered.length) % filtered.length);
      }
      return;
    }
    if (e.key === "Enter" && filtered[selectedIdx]) {
      e.preventDefault();
      execute(filtered[selectedIdx]);
    }
  };

  return (
    <div
      class="absolute inset-0 z-[120] flex items-start justify-center pt-10 sm:pt-16 px-3 sm:px-6"
      style="background: rgba(6, 6, 10, 0.78); backdrop-filter: blur(4px);"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Terminal command palette"
    >
      <div
        class="w-full max-w-xl rounded-xl border-2 overflow-hidden shadow-2xl animate-dropdown-open"
        style="background: var(--crt-screen-bg, #0A0B0F); border-color: var(--crt-accent, #FF6B9D); box-shadow: 0 0 36px var(--crt-top-bar-glow, rgba(255, 107, 157, 0.3));"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={handleKeyDown}
      >
        {/* Prompt Input */}
        <div
          class="flex items-center gap-2.5 px-3.5 py-3 border-b"
          style="border-color: var(--crt-border-subtle); background: rgba(255, 255, 255, 0.03);"
        >
          <span
            class="font-mono font-black text-sm"
            style="color: var(--crt-accent, #FF6B9D);"
            aria-hidden="true"
          >
            &gt;
          </span>
          <input
            ref={inputRef}
            type="text"
            value={query}
            onInput={(e) => {
              setQuery((e.target as HTMLInputElement).value);
              setSelectedIdx(0);
            }}
            placeholder="run mode, mirror, theme, sample, fullscreen..."
            aria-label="Filter terminal commands"
            class="tui-bare-input flex-1 bg-transparent font-mono text-sm font-bold focus:outline-none placeholder:opacity-45"
            style="color: var(--crt-ink, #FFF7EE);"
          />
          <button
            type="button"
            onClick={onClose}
            class="px-1.5 py-0.5 rounded border font-mono text-[10px] font-bold opacity-75 hover:opacity-100"
            style="border-color: var(--crt-border-subtle); color: var(--crt-secondary, #FFB482);"
          >
            ESC
          </button>
        </div>

        {/* Command List */}
        <div class="max-h-[55dvh] overflow-y-auto custom-scrollbar p-1.5 space-y-0.5">
          {filtered.length === 0
            ? (
              <div
                class="px-4 py-8 text-center font-mono text-xs opacity-70"
                style="color: var(--crt-ink-muted);"
              >
                No command matching "{query}"
              </div>
            )
            : filtered.map((cmd, idx) => {
              const isSel = idx === selectedIdx;
              return (
                <button
                  type="button"
                  key={cmd.id}
                  onMouseEnter={() => {
                    if (selectedIdx !== idx) {
                      setSelectedIdx(idx);
                      sounds.hover();
                    }
                  }}
                  onClick={() => execute(cmd)}
                  class="w-full text-left px-3 py-2 rounded-lg font-mono text-xs sm:text-sm flex items-center justify-between gap-3 transition-colors"
                  style={isSel
                    ? "background: var(--crt-accent, #FF6B9D); color: #0A0B0F;"
                    : "background: transparent; color: var(--crt-ink, #FFF7EE);"}
                >
                  <div class="flex items-center gap-2 min-w-0">
                    <span
                      class="font-black w-3 shrink-0"
                      aria-hidden="true"
                    >
                      {isSel ? "▸" : " "}
                    </span>
                    <span
                      class="text-[10px] font-black px-1.5 py-0.5 rounded shrink-0"
                      style={isSel
                        ? "background: rgba(10, 11, 15, 0.22); color: #0A0B0F;"
                        : "background: rgba(255, 255, 255, 0.06); color: var(--crt-secondary, #FFB482);"}
                    >
                      {cmd.group}
                    </span>
                    <span class="font-bold shrink-0">{cmd.label}</span>
                    {cmd.hint && (
                      <span
                        class={`hidden sm:inline text-[11px] truncate ${
                          isSel ? "opacity-80" : "opacity-55"
                        }`}
                      >
                        — {cmd.hint}
                      </span>
                    )}
                  </div>
                  {cmd.shortcut && (
                    <kbd
                      class="px-1.5 py-0.5 rounded border text-[10px] font-bold shrink-0"
                      style={isSel
                        ? "border-color: rgba(10, 11, 15, 0.35); color: #0A0B0F;"
                        : "border-color: var(--crt-border-subtle); color: var(--crt-ink-muted);"}
                    >
                      {cmd.shortcut}
                    </kbd>
                  )}
                </button>
              );
            })}
        </div>

        {/* Footer Legend */}
        <div
          class="px-3.5 py-2 border-t font-mono text-[10px] flex items-center justify-between opacity-75"
          style="border-color: var(--crt-border-subtle); color: var(--crt-ink-muted);"
        >
          <span>[↑↓] move · [⏎] execute · [esc] dismiss</span>
          <span>{filtered.length} cmds</span>
        </div>
      </div>
    </div>
  );
}
