// ===================================================================
// TUI KEYMAP / HELP OVERLAY (?)
// ===================================================================

import { useEffect } from "preact/hooks";
import { sounds } from "../utils/sounds.ts";

interface TuiHelpOverlayProps {
  open: boolean;
  onClose: () => void;
}

const KEY_GROUPS = [
  {
    title: "MODES",
    items: [
      ["1", "Image / Drop splash"],
      ["2", "Webcam Scrying Mirror"],
      ["3", "Text & ANSI Forge"],
      ["4", "ASCII Museum Archive"],
      // ["5", "Retro ASCII Arcade"],
    ],
  },
  {
    title: "TERMINAL",
    items: [
      ["⌘K or /", "Open command palette"],
      ["F", "Toggle Fullscreen CRT"],
      ["T", "Cycle chassis theme"],
      ["G", "Cycle CRT shader (Subtle/Heavy/Raw)"],
      ["E", "Cycle TTE reveal animation"],
      ["M", "Mute / unmute synth audio"],
      ["?", "Toggle this keymap"],
      ["ESC", "Close overlay / exit fullscreen"],
    ],
  },
  {
    title: "STAGE CONTROLS",
    items: [
      ["⌘V / Ctrl+V", "Paste image from clipboard"],
      ["[ / ]", "Decrease / increase ASCII columns"],
      ["SPACE", "Freeze / resume Scrying Mirror"],
      ["C", "Cycle color palette"],
      ["H", "Hide / show stage controls HUD"],
      ["← / →", "Step gallery art, fonts, or menu items"],
      ["R", "Shuffle font, sample, or gallery piece"],
    ],
  },
];

export function TuiHelpOverlay({ open, onClose }: TuiHelpOverlayProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" || e.key === "?") {
        e.preventDefault();
        sounds.keyTick();
        onClose();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      class="absolute inset-0 z-[120] flex items-center justify-center p-3 sm:p-6"
      style="background: rgba(6, 6, 10, 0.82); backdrop-filter: blur(4px);"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Keyboard shortcuts"
    >
      <div
        class="w-full max-w-2xl max-h-[82dvh] overflow-y-auto custom-scrollbar rounded-[2px] border p-4 sm:p-6 font-mono space-y-4 animate-dropdown-open"
        style="background: var(--crt-screen-bg, #0A0B0F); border-color: var(--crt-secondary, #FFB482); box-shadow: 0 14px 40px rgba(0, 0, 0, 0.85);"
        onClick={(e) => e.stopPropagation()}
      >
        <div
          class="flex items-center justify-between pb-2.5 border-b"
          style="border-color: var(--crt-border-subtle);"
        >
          <div>
            <p
              class="text-xs sm:text-sm font-black tracking-widest uppercase"
              style="color: var(--crt-accent, #FF6B9D);"
            >
              ┏┅ KEYMAP · MOUSE &amp; KEYBOARD MATRIX ┅┓
            </p>
            <p
              class="text-[11px] mt-0.5 opacity-75"
              style="color: var(--crt-ink-muted);"
            >
              Everything responds to both pointer clicks and terminal keys.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              sounds.click();
              onClose();
            }}
            class="w-8 h-8 rounded-lg border flex items-center justify-center font-black transition-transform hover:scale-105 active:scale-95"
            style="border-color: var(--crt-border-subtle); color: var(--crt-ink);"
            aria-label="Close keyboard shortcuts"
          >
            ✕
          </button>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {KEY_GROUPS.map((group) => (
            <div key={group.title} class="space-y-2">
              <div
                class="text-[11px] font-black tracking-widest uppercase"
                style="color: var(--crt-secondary, #FFB482);"
              >
                ── {group.title}
              </div>
              <div class="space-y-1.5">
                {group.items.map(([key, desc]) => (
                  <div
                    key={key}
                    class="flex items-start justify-between gap-2 text-[11px]"
                  >
                    <kbd
                      class="px-1.5 py-0.5 rounded border font-black shrink-0"
                      style="border-color: var(--crt-border-subtle); background: rgba(255,255,255,0.05); color: var(--crt-cyan, #6EE7F9);"
                    >
                      {key}
                    </kbd>
                    <span
                      class="text-right leading-tight opacity-85"
                      style="color: var(--crt-ink);"
                    >
                      {desc}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
