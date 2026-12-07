import { useEffect, useRef, useState } from "preact/hooks";
import { createThemeSystem, type Theme } from "../theme-system/mod.ts";
import {
  asciifierThemeConfig,
  generateAsciifierRandomTheme,
  themes,
} from "../theme-system/asciifier-themes.ts";
import { sounds } from "../utils/sounds.ts";
import { analytics } from "../utils/analytics.ts";

export default function ThemeIsland() {
  const [currentTheme, setCurrentTheme] = useState<Theme>(themes[0]);
  const [showPicker, setShowPicker] = useState(false);
  const [themeSystem] = useState(() => createThemeSystem(asciifierThemeConfig));
  const [grainLevel, setGrainLevel] = useState(0.06);
  const [scanLevel, setScanLevel] = useState(0.03);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const theme = themeSystem.init();
    setCurrentTheme(theme);

    const unsubscribe = themeSystem.subscribe((next) => {
      setCurrentTheme(next);
    });

    sounds.init();

    const savedGrain = localStorage.getItem("vintage-grain");
    const savedScan = localStorage.getItem("vintage-scan");
    if (savedGrain) setGrainLevel(parseFloat(savedGrain));
    if (savedScan) setScanLevel(parseFloat(savedScan));

    return unsubscribe;
  }, []);

  useEffect(() => {
    const grainLayer = document.getElementById("grain-layer");
    if (grainLayer) {
      (grainLayer as HTMLElement).style.opacity = grainLevel.toString();
    }
    const scanLayer = document.getElementById("scan-layer");
    if (scanLayer) {
      (scanLayer as HTMLElement).style.opacity = scanLevel.toString();
    }
    localStorage.setItem("vintage-grain", grainLevel.toString());
    localStorage.setItem("vintage-scan", scanLevel.toString());
  }, [grainLevel, scanLevel]);

  useEffect(() => {
    if (!showPicker) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setShowPicker(false);
      }
    };
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setShowPicker(false);
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKey);
    };
  }, [showPicker]);

  const handleThemeChange = (theme: Theme) => {
    sounds.click();
    analytics.trackThemeChanged(currentTheme.name, theme.name);
    themeSystem.setTheme(theme.name);
    setShowPicker(false);
  };

  const generateRandomTheme = () => {
    sounds.click();
    const isDark = currentTheme.name.includes("DUSK");
    const randomTheme = generateAsciifierRandomTheme(!isDark);
    themeSystem.applyTheme(randomTheme);
    setCurrentTheme(randomTheme);
  };

  return (
    <div class="relative" ref={dropdownRef}>
      <button
        type="button"
        onClick={() => {
          sounds.click();
          setShowPicker(!showPicker);
        }}
        onMouseEnter={() => sounds.hover()}
        aria-label="Open theme picker"
        class="group relative px-3.5 py-2 rounded-xl font-mono text-xs font-black shadow-brutal hover:shadow-brutal-lg hover:-translate-y-0.5 transition-all active:scale-95"
        style="background-color: var(--color-accent, #FF4FA3); color: #1E1714; border: 3px solid var(--color-border, #1E1714)"
        title="Switch visual theme"
      >
        <span>{currentTheme.name.split(" ")[0]}</span>
        <span class="ml-1.5 opacity-80 text-[10px]" aria-hidden="true">
          {showPicker ? "▲" : "▼"}
        </span>
      </button>

      {showPicker && (
        <div
          class="absolute top-full right-0 mt-2 w-60 max-h-[80dvh] rounded-2xl shadow-brutal-lg overflow-y-auto house-scrollbar animate-dropdown-open z-50"
          style="background-color: var(--color-base-solid, #FFFEF7); border: 3px solid var(--color-border, #1E1714)"
        >
          <div class="p-3.5 font-mono space-y-2.5">
            <div class="space-y-2">
              {themes.map((theme) => {
                const selected = currentTheme.name === theme.name;
                return (
                  <button
                    type="button"
                    key={theme.name}
                    onClick={() => handleThemeChange(theme)}
                    onMouseEnter={() => sounds.hover()}
                    class="w-full text-left px-3 py-2.5 rounded-xl text-xs font-mono hover:scale-[1.01] transition-all flex items-center justify-between gap-2"
                    style={`
                      background-color: ${theme.secondary};
                      color: ${theme.text};
                      border: 2px solid ${theme.border};
                      ${
                      selected
                        ? `box-shadow: 0 0 0 2px ${theme.accent} inset;`
                        : ""
                    }
                    `}
                  >
                    <div class="flex items-center gap-2 min-w-0">
                      <span
                        class="w-3.5 h-3.5 rounded-full border border-black/30 flex-shrink-0"
                        style={`background-color: ${theme.accent};`}
                        aria-hidden="true"
                      />
                      <span class="font-black tracking-wide uppercase truncate">
                        {theme.name}
                      </span>
                    </div>
                    {selected && <span class="font-black">✓</span>}
                  </button>
                );
              })}
            </div>

            <div
              class="border-t-2 opacity-20"
              style="border-color: var(--color-border, #1E1714)"
            />

            <button
              type="button"
              onClick={generateRandomTheme}
              aria-label="Generate random theme"
              class="w-full px-3 py-2 rounded-xl text-xs font-mono font-black hover:scale-[1.01] transition-all uppercase tracking-wide"
              style="background: linear-gradient(90deg, #FFE45E 0%, #FF85C2 55%, #38F2FF 100%); color: #1E1714; border: 2px solid #1E1714;"
            >
              Shuffle Vibe
            </button>

            <div
              class="border-t-2 opacity-20"
              style="border-color: var(--color-border, #1E1714)"
            />

            <div class="space-y-2.5">
              <div>
                <label
                  class="flex items-center justify-between text-[11px] font-mono mb-1"
                  style="color: var(--color-text, #1E1714)"
                >
                  <span class="uppercase font-black">Grain</span>
                  <span class="opacity-65">
                    {Math.round(grainLevel * 100)}%
                  </span>
                </label>
                <input
                  type="range"
                  min="0"
                  max="0.4"
                  step="0.01"
                  value={grainLevel}
                  aria-label="Adjust grain texture intensity"
                  onInput={(e) =>
                    setGrainLevel(
                      parseFloat((e.target as HTMLInputElement).value),
                    )}
                  class="w-full h-2 rounded-full outline-none cursor-pointer"
                  style="accent-color: var(--color-accent, #FF4FA3);"
                />
              </div>

              <div>
                <label
                  class="flex items-center justify-between text-[11px] font-mono mb-1"
                  style="color: var(--color-text, #1E1714)"
                >
                  <span class="uppercase font-black">Scanlines</span>
                  <span class="opacity-65">{Math.round(scanLevel * 100)}%</span>
                </label>
                <input
                  type="range"
                  min="0"
                  max="0.2"
                  step="0.01"
                  value={scanLevel}
                  aria-label="Adjust scanline intensity"
                  onInput={(e) =>
                    setScanLevel(
                      parseFloat((e.target as HTMLInputElement).value),
                    )}
                  class="w-full h-2 rounded-full outline-none cursor-pointer"
                  style="accent-color: var(--color-accent, #FF4FA3);"
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
