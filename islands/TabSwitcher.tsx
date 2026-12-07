import { Signal } from "@preact/signals";
import { sounds } from "../utils/sounds.ts";

interface TabSwitcherProps {
  activeTab: Signal<string>;
}

export default function TabSwitcher({ activeTab }: TabSwitcherProps) {
  const handleTabChange = (tab: string) => {
    sounds.click();
    activeTab.value = tab;
  };
  return (
    <div class="flex w-full sm:w-auto">
      <div
        class="flex w-full sm:w-auto border-3 sm:border-4 rounded-xl overflow-hidden shadow-brutal"
        style="border-color: var(--color-border, #1E1714)"
      >
        <button
          type="button"
          onClick={() => handleTabChange("image")}
          onMouseEnter={() => sounds.hover()}
          aria-label="Switch to image to ASCII converter"
          class={`flex-1 sm:flex-none px-2 py-3 sm:px-4 sm:py-3 md:px-5 md:py-3 font-mono font-black text-xs sm:text-sm md:text-base transition-all duration-200 ${
            activeTab.value === "image"
              ? "shadow-brutal-inset"
              : "hover:opacity-90"
          }`}
          style={activeTab.value === "image"
            ? "background-color: var(--color-accent, #FF4FA3); color: #1E1714;"
            : "background-color: var(--color-base-solid, #FFFEF7); color: var(--color-text, #1E1714);"}
        >
          <span class="sm:hidden">IMAGE</span>
          <span class="hidden sm:inline md:hidden">IMAGE</span>
          <span class="hidden md:inline">IMAGE → ASCII</span>
        </button>
        <div
          class="w-0.5"
          style="background-color: var(--color-border, #1E1714)"
        >
        </div>
        <button
          type="button"
          onClick={() => handleTabChange("text")}
          onMouseEnter={() => sounds.hover()}
          aria-label="Switch to text to ASCII converter"
          class={`flex-1 sm:flex-none px-2 py-3 sm:px-4 sm:py-3 md:px-5 md:py-3 font-mono font-black text-xs sm:text-sm md:text-base transition-all duration-200 ${
            activeTab.value === "text"
              ? "shadow-brutal-inset"
              : "hover:opacity-90"
          }`}
          style={activeTab.value === "text"
            ? "background-color: var(--color-accent, #FF4FA3); color: #1E1714;"
            : "background-color: var(--color-base-solid, #FFFEF7); color: var(--color-text, #1E1714);"}
        >
          <span class="sm:hidden">TEXT</span>
          <span class="hidden sm:inline md:hidden">TEXT</span>
          <span class="hidden md:inline">TEXT &amp; ANSI</span>
        </button>
        <div
          class="w-0.5"
          style="background-color: var(--color-border, #1E1714)"
        >
        </div>
        <button
          type="button"
          onClick={() => handleTabChange("gallery")}
          onMouseEnter={() => sounds.hover()}
          aria-label="Switch to ASCII art gallery"
          class={`flex-1 sm:flex-none px-2 py-3 sm:px-4 sm:py-3 md:px-5 md:py-3 font-mono font-black text-xs sm:text-sm md:text-base transition-all duration-200 ${
            activeTab.value === "gallery"
              ? "shadow-brutal-inset"
              : "hover:opacity-90"
          }`}
          style={activeTab.value === "gallery"
            ? "background-color: var(--color-accent, #FF4FA3); color: #1E1714;"
            : "background-color: var(--color-base-solid, #FFFEF7); color: var(--color-text, #1E1714);"}
        >
          <span class="sm:hidden">GALLERY</span>
          <span class="hidden sm:inline md:hidden">GALLERY</span>
          <span class="hidden md:inline">GALLERY</span>
        </button>
        <div
          class="w-0.5"
          style="background-color: var(--color-border, #1E1714)"
        >
        </div>
        <button
          type="button"
          onClick={() => handleTabChange("arcade")}
          onMouseEnter={() => sounds.hover()}
          aria-label="Switch to retro ASCII arcade"
          class={`flex-1 sm:flex-none px-2 py-3 sm:px-4 sm:py-3 md:px-5 md:py-3 font-mono font-black text-xs sm:text-sm md:text-base transition-all duration-200 ${
            activeTab.value === "arcade"
              ? "shadow-brutal-inset"
              : "hover:opacity-90"
          }`}
          style={activeTab.value === "arcade"
            ? "background-color: var(--color-accent, #FF4FA3); color: #1E1714;"
            : "background-color: var(--color-base-solid, #FFFEF7); color: var(--color-text, #1E1714);"}
        >
          <span class="sm:hidden">PLAY</span>
          <span class="hidden sm:inline md:hidden">PLAY</span>
          <span class="hidden md:inline">RETRO PLAY</span>
        </button>
      </div>

      <style>
        {`
        .shadow-brutal-inset {
          box-shadow: inset 4px 4px 0px rgba(0, 0, 0, 0.3);
        }
        .shadow-brutal-sm {
          box-shadow: 2px 2px 0 rgba(0, 0, 0, 0.1);
        }
      `}
      </style>
    </div>
  );
}
