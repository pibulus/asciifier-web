// ===================================================================
// CRT CHASSIS & PHOSPHOR THEMES
// ===================================================================
// Anchored to the signature ASCIIFIER mockup palette:
// Warm striped paper backdrop + Peach→Coral→Hot-Pink→Violet bezel
// + deep obsidian CRT glass + pink/peach ASCII halftone dither bars.

import { type PaletteId } from "./ansi-engine.ts";

export type CrtThemeId =
  | "mockup-sunset"
  | "midnight-neon"
  | "phosphor-crt"
  | "bishop-amber"
  | "vapor-paper";

export type CrtFxTier = "subtle" | "heavy" | "raw";

export interface CrtTheme {
  id: CrtThemeId;
  name: string;
  shortName: string;
  vibe: string;
  isDarkRoom: boolean;
  /** Outer viewport stripe background colors */
  outerBgA: string;
  outerBgB: string;
  /** Thick rounded gradient bezel wrapping the CRT screen */
  bezelGradient: string;
  bezelShadow: string;
  /** CRT interior glass */
  screenBg: string;
  screenRadial: string;
  /** Top and bottom ASCII halftone dither bars */
  topBarColor: string;
  topBarGlow: string;
  bottomBarColor: string;
  bottomBarGlow: string;
  /** Primary & secondary phosphor inks */
  accent: string;
  accentSoft: string;
  secondary: string;
  cyan: string;
  ink: string;
  inkMuted: string;
  borderSubtle: string;
  /** Hero ASCIIFIER row gradient stops (top -> bottom, 6 rows) */
  heroRowColors: string[];
  /** Default ANSI art palette that matches this chassis */
  defaultArtPalette: PaletteId;
  /** Swatch gradient for theme picker */
  swatch: string;
}

export const CRT_THEMES: CrtTheme[] = [
  {
    id: "mockup-sunset",
    name: "SUNSET PAPER",
    shortName: "SUNSET",
    vibe: "striped warm paper · peach-pink-violet bezel",
    isDarkRoom: false,
    outerBgA: "#FCFBF7",
    outerBgB: "#EEEBE5",
    bezelGradient:
      "linear-gradient(135deg, #FFB081 0%, #FF8094 34%, #FF6B9D 56%, #DC70B1 78%, #9E7AD6 100%)",
    bezelShadow:
      "10px 10px 0 rgba(30, 23, 20, 0.11), 0 22px 54px rgba(30, 23, 20, 0.16)",
    screenBg: "#0A0B0F",
    screenRadial:
      "radial-gradient(95% 60% at 50% 0%, rgba(255, 107, 157, 0.07) 0%, rgba(158, 122, 214, 0.025) 45%, transparent 100%)",
    topBarColor: "#FF6B9D",
    topBarGlow: "rgba(255, 107, 157, 0.5)",
    bottomBarColor: "#FFB482",
    bottomBarGlow: "rgba(255, 180, 130, 0.48)",
    accent: "#FF6B9D",
    accentSoft: "rgba(255, 107, 157, 0.18)",
    secondary: "#FFB482",
    cyan: "#6EE7F9",
    ink: "#FFF7EE",
    inkMuted: "#A99FB4",
    borderSubtle: "rgba(255, 180, 130, 0.22)",
    heroRowColors: [
      "#FFB482",
      "#FFA188",
      "#FF8B90",
      "#FF7598",
      "#FA5FA0",
      "#EC4B9A",
    ],
    defaultArtPalette: "asciifier",
    swatch: "linear-gradient(135deg, #FFB081 0%, #FF6B9D 55%, #9E7AD6 100%)",
  },
  {
    id: "midnight-neon",
    name: "HEXBLOOP DUSK",
    shortName: "DUSK",
    vibe: "dark room stripes · electric pink & cyan",
    isDarkRoom: true,
    outerBgA: "#120F1C",
    outerBgB: "#181426",
    bezelGradient:
      "linear-gradient(135deg, #38F2FF 0%, #A855F7 48%, #FF4FA3 100%)",
    bezelShadow:
      "0 0 42px rgba(168, 85, 247, 0.3), 0 24px 64px rgba(0, 0, 0, 0.65)",
    screenBg: "#090812",
    screenRadial:
      "radial-gradient(100% 65% at 24% 0%, rgba(168, 85, 247, 0.12) 0%, rgba(56, 242, 255, 0.04) 48%, transparent 100%)",
    topBarColor: "#FF4FA3",
    topBarGlow: "rgba(255, 79, 163, 0.55)",
    bottomBarColor: "#38F2FF",
    bottomBarGlow: "rgba(56, 242, 255, 0.5)",
    accent: "#FF52C6",
    accentSoft: "rgba(255, 82, 198, 0.18)",
    secondary: "#38F2FF",
    cyan: "#38F2FF",
    ink: "#F8F3FF",
    inkMuted: "#A598BE",
    borderSubtle: "rgba(56, 242, 255, 0.22)",
    heroRowColors: [
      "#6BF7FF",
      "#76D4FF",
      "#A5A6FF",
      "#D184FF",
      "#F565DA",
      "#FF4FA3",
    ],
    defaultArtPalette: "softstack-neon",
    swatch: "linear-gradient(135deg, #38F2FF 0%, #A855F7 50%, #FF4FA3 100%)",
  },
  {
    id: "phosphor-crt",
    name: "PHOSPHOR CRT",
    shortName: "GREEN",
    vibe: "terminal bunker · emerald P31 glow",
    isDarkRoom: true,
    outerBgA: "#0A120E",
    outerBgB: "#0F1A14",
    bezelGradient:
      "linear-gradient(135deg, #7FFFB2 0%, #2BFF88 45%, #14B8A6 100%)",
    bezelShadow:
      "0 0 38px rgba(43, 255, 136, 0.24), 0 24px 64px rgba(0, 0, 0, 0.7)",
    screenBg: "#060C08",
    screenRadial:
      "radial-gradient(95% 65% at 50% 0%, rgba(43, 255, 136, 0.09) 0%, transparent 62%)",
    topBarColor: "#2BFF88",
    topBarGlow: "rgba(43, 255, 136, 0.52)",
    bottomBarColor: "#5EEAD4",
    bottomBarGlow: "rgba(94, 234, 212, 0.45)",
    accent: "#2BFF88",
    accentSoft: "rgba(43, 255, 136, 0.16)",
    secondary: "#7FFFB2",
    cyan: "#5EEAD4",
    ink: "#E2FFE9",
    inkMuted: "#7EB994",
    borderSubtle: "rgba(43, 255, 136, 0.22)",
    heroRowColors: [
      "#B8FFD5",
      "#7FFFB2",
      "#4BFF9B",
      "#2BFF88",
      "#18E07A",
      "#14B8A6",
    ],
    defaultArtPalette: "toxic",
    swatch: "linear-gradient(135deg, #7FFFB2 0%, #2BFF88 55%, #14B8A6 100%)",
  },
  {
    id: "bishop-amber",
    name: "BISHOP AMBER",
    shortName: "AMBER",
    vibe: "warm phosphor · monochrome amber desk",
    isDarkRoom: true,
    outerBgA: "#140F09",
    outerBgB: "#1C150D",
    bezelGradient:
      "linear-gradient(135deg, #FFE27A 0%, #FFB338 50%, #E06D3B 100%)",
    bezelShadow:
      "0 0 38px rgba(255, 179, 56, 0.24), 0 24px 64px rgba(0, 0, 0, 0.7)",
    screenBg: "#0B0804",
    screenRadial:
      "radial-gradient(95% 65% at 50% 0%, rgba(255, 179, 56, 0.09) 0%, transparent 60%)",
    topBarColor: "#FFB338",
    topBarGlow: "rgba(255, 179, 56, 0.5)",
    bottomBarColor: "#FFE27A",
    bottomBarGlow: "rgba(255, 226, 122, 0.45)",
    accent: "#FFB338",
    accentSoft: "rgba(255, 179, 56, 0.18)",
    secondary: "#FFE27A",
    cyan: "#F8B468",
    ink: "#FFEFD2",
    inkMuted: "#B89363",
    borderSubtle: "rgba(255, 179, 56, 0.24)",
    heroRowColors: [
      "#FFF0A6",
      "#FFE27A",
      "#FFC952",
      "#FFB338",
      "#F0912E",
      "#E06D3B",
    ],
    defaultArtPalette: "amber",
    swatch: "linear-gradient(135deg, #FFE27A 0%, #FFB338 55%, #E06D3B 100%)",
  },
  {
    id: "vapor-paper",
    name: "VAPOR PAPER",
    shortName: "VAPOR",
    vibe: "striped cream · pastel aqua & lilac bezel",
    isDarkRoom: false,
    outerBgA: "#FAF9F5",
    outerBgB: "#EAE9F0",
    bezelGradient:
      "linear-gradient(135deg, #6BF7E4 0%, #7BD8FF 38%, #C09BFF 72%, #FF85C2 100%)",
    bezelShadow:
      "10px 10px 0 rgba(30, 23, 20, 0.1), 0 22px 54px rgba(40, 32, 68, 0.16)",
    screenBg: "#0B0B14",
    screenRadial:
      "radial-gradient(95% 65% at 50% 0%, rgba(123, 216, 255, 0.08) 0%, rgba(192, 155, 255, 0.035) 48%, transparent 100%)",
    topBarColor: "#7BD8FF",
    topBarGlow: "rgba(123, 216, 255, 0.48)",
    bottomBarColor: "#FF9AD5",
    bottomBarGlow: "rgba(255, 154, 213, 0.48)",
    accent: "#7BD8FF",
    accentSoft: "rgba(123, 216, 255, 0.18)",
    secondary: "#FF9AD5",
    cyan: "#6BF7E4",
    ink: "#F7FAFF",
    inkMuted: "#9BA3BC",
    borderSubtle: "rgba(123, 216, 255, 0.22)",
    heroRowColors: [
      "#6BF7E4",
      "#7BE3FA",
      "#96C6FF",
      "#B9A7FF",
      "#DF94F0",
      "#FF85C2",
    ],
    defaultArtPalette: "vapor",
    swatch: "linear-gradient(135deg, #6BF7E4 0%, #96C6FF 50%, #FF85C2 100%)",
  },
];

export const CRT_THEME_MAP: Record<CrtThemeId, CrtTheme> = Object.fromEntries(
  CRT_THEMES.map((t) => [t.id, t]),
) as Record<CrtThemeId, CrtTheme>;

export const CRT_THEME_STORAGE_KEY = "asciifier-crt-theme-v2";
export const CRT_FX_STORAGE_KEY = "asciifier-crt-fx-v2";

export function getCrtTheme(id?: string | null): CrtTheme {
  if (id && id in CRT_THEME_MAP) {
    return CRT_THEME_MAP[id as CrtThemeId];
  }
  return CRT_THEMES[0];
}

export function loadSavedCrtThemeId(): CrtThemeId {
  if (typeof localStorage === "undefined") return "mockup-sunset";
  try {
    const saved = localStorage.getItem(CRT_THEME_STORAGE_KEY);
    if (saved && saved in CRT_THEME_MAP) return saved as CrtThemeId;
  } catch {
    // Ignore storage errors
  }
  return "mockup-sunset";
}

export function saveCrtThemeId(id: CrtThemeId): void {
  if (typeof localStorage === "undefined") return;
  try {
    localStorage.setItem(CRT_THEME_STORAGE_KEY, id);
  } catch {
    // Ignore storage errors
  }
}

export function loadSavedCrtFxTier(): CrtFxTier {
  if (typeof localStorage === "undefined") return "subtle";
  try {
    const saved = localStorage.getItem(CRT_FX_STORAGE_KEY);
    if (saved === "subtle" || saved === "heavy" || saved === "raw") {
      return saved;
    }
  } catch {
    // Ignore storage errors
  }
  return "subtle";
}

export function saveCrtFxTier(tier: CrtFxTier): void {
  if (typeof localStorage === "undefined") return;
  try {
    localStorage.setItem(CRT_FX_STORAGE_KEY, tier);
  } catch {
    // Ignore storage errors
  }
}

export function applyCrtThemeToDocument(theme: CrtTheme): void {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  root.dataset.crtTheme = theme.id;
  root.style.setProperty("--crt-outer-a", theme.outerBgA);
  root.style.setProperty("--crt-outer-b", theme.outerBgB);
  root.style.setProperty("--crt-bezel", theme.bezelGradient);
  root.style.setProperty("--crt-bezel-shadow", theme.bezelShadow);
  root.style.setProperty("--crt-screen-bg", theme.screenBg);
  root.style.setProperty("--crt-screen-radial", theme.screenRadial);
  root.style.setProperty("--crt-top-bar", theme.topBarColor);
  root.style.setProperty("--crt-top-bar-glow", theme.topBarGlow);
  root.style.setProperty("--crt-bot-bar", theme.bottomBarColor);
  root.style.setProperty("--crt-bot-bar-glow", theme.bottomBarGlow);
  root.style.setProperty("--crt-accent", theme.accent);
  root.style.setProperty("--crt-accent-soft", theme.accentSoft);
  root.style.setProperty("--crt-secondary", theme.secondary);
  root.style.setProperty("--crt-cyan", theme.cyan);
  root.style.setProperty("--crt-ink", theme.ink);
  root.style.setProperty("--crt-ink-muted", theme.inkMuted);
  root.style.setProperty("--crt-border-subtle", theme.borderSubtle);
  // Keep legacy theme vars harmonized for modals/toasts
  root.style.setProperty("--color-accent", theme.accent);
  root.style.setProperty("--stage-glow", theme.topBarGlow);
}

/**
 * Exact 6-line Doom FIGlet hero wordmark matching the iconic ASCIIFIER CRT mockup.
 */
export const DOOM_HERO_LINES: string[] = [
  "  ___   _____  _____  _____  _____ ______  _____  _____ ______ ",
  " / _ \\ /  ___|/  __ \\|_   _||_   _||  ___||_   _||  ___|| ___ \\",
  "/ /_\\ \\\\ `--. | /  \\/  | |    | |  | |_     | |  | |__  | |_/ /",
  "|  _  | `--. \\| |      | |    | |  |  _|    | |  |  __| |    / ",
  "| | | |/\\__/ /| \\__/\\ _| |_  _| |_ | |     _| |_ | |___ | |\\ \\ ",
  "\\_| |_/\\____/  \\____/ \\___/  \\___/ \\_|     \\___/ \\____/ \\_| \\_|",
];
