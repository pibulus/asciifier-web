// 🎨 Asciifier theme configuration — Soft Neo Toybrut + Hexbloop Chromatic Glow
// Zero maroon/brown text; warm cream (#FFFEF7 / #FBF1E4) & warm ink (#1E1714) defaults.

import type { Theme, ThemeSystemConfig } from "./mod.ts";
import { RandomThemeGenerator } from "./mod.ts";

export const vintageCream: Theme = {
  name: "VINTAGE CREAM",
  vibe: "warm paper + fluoro pink glow",
  base: "linear-gradient(145deg, #FFFEF7 0%, #FDF6EC 100%)",
  secondary: "#FBF1E4",
  accent: "#FF4FA3",
  text: "#1E1714",
  textSecondary: "#4A423D",
  border: "#1E1714",
  cssVars: {
    "--color-base-solid": "#FFFEF7",
    "--stage-glow": "rgba(255, 79, 163, 0.38)",
    "--chromatic-a": "rgba(255, 79, 163, 0.32)",
    "--chromatic-b": "rgba(56, 242, 255, 0.28)",
  },
};

export const hexbloopDusk: Theme = {
  name: "HEXBLOOP DUSK",
  vibe: "midnight chromatic neon",
  base:
    "radial-gradient(circle at 20% 0%, #241538 0%, #0F0C1A 60%, #090812 100%)",
  secondary: "#1B152B",
  accent: "#FF52C6",
  text: "#F8F3FF",
  textSecondary: "#C5B9DE",
  border: "#FF52C6",
  cssVars: {
    "--color-base-solid": "#0F0C1A",
    "--stage-glow": "rgba(255, 82, 198, 0.52)",
    "--chromatic-a": "rgba(255, 82, 198, 0.45)",
    "--chromatic-b": "rgba(56, 242, 255, 0.45)",
  },
};

export const terminalDusk: Theme = {
  name: "TERMINAL DUSK",
  vibe: "phosphor crt console",
  base: "radial-gradient(circle at 50% 0%, #10241A 0%, #090E0C 70%)",
  secondary: "#131D18",
  accent: "#2BFF88",
  text: "#D9FFE9",
  textSecondary: "#7CE6AE",
  border: "#2BFF88",
  cssVars: {
    "--color-base-solid": "#090E0C",
    "--stage-glow": "rgba(43, 255, 136, 0.45)",
    "--chromatic-a": "rgba(43, 255, 136, 0.4)",
    "--chromatic-b": "rgba(56, 242, 255, 0.3)",
  },
};

export const risoClash: Theme = {
  name: "RISO CLASH",
  vibe: "sunlit paper + fluoro riso",
  base: "linear-gradient(145deg, #FFFEF7 0%, #FFF9DF 100%)",
  secondary: "#FFF1B8",
  accent: "#FF3B9A",
  text: "#1E1714",
  textSecondary: "#3E3834",
  border: "#1E1714",
  cssVars: {
    "--color-base-solid": "#FFFEF7",
    "--stage-glow": "rgba(255, 59, 154, 0.42)",
    "--chromatic-a": "rgba(255, 59, 154, 0.35)",
    "--chromatic-b": "rgba(255, 216, 77, 0.4)",
  },
};

export const cyberMint: Theme = {
  name: "CYBER MINT",
  vibe: "cool paper + electric aqua",
  base: "linear-gradient(145deg, #F7FFFD 0%, #ECFBF6 100%)",
  secondary: "#DFF8F0",
  accent: "#00D4B4",
  text: "#1E1714",
  textSecondary: "#3A4744",
  border: "#1E1714",
  cssVars: {
    "--color-base-solid": "#F7FFFD",
    "--stage-glow": "rgba(0, 212, 180, 0.4)",
    "--chromatic-a": "rgba(0, 212, 180, 0.35)",
    "--chromatic-b": "rgba(255, 79, 163, 0.28)",
  },
};

export function generateAsciifierRandomTheme(
  preferLight: boolean = true,
): Theme {
  const randomTheme = RandomThemeGenerator.generateHarmonicTheme(
    preferLight ? "light" : "dark",
  );

  // Guard against any brown/maroon drift in random light themes
  if (preferLight) {
    randomTheme.text = "#1E1714";
    randomTheme.border = "#1E1714";
  }

  const asciiVibes = [
    "chromatic dream",
    "hexbloop haze",
    "retro phosphor",
    "bbs sunset",
    "neon tape",
    "soft geometry",
    "signal drift",
    "demoscene glow",
  ];

  randomTheme.name = "RANDOM";
  randomTheme.vibe = asciiVibes[Math.floor(Math.random() * asciiVibes.length)];
  randomTheme.cssVars = {
    "--color-base-solid": randomTheme.base.includes("gradient")
      ? randomTheme.base.match(/#[0-9A-Fa-f]{6}/)?.[0] || "#FFFEF7"
      : randomTheme.base,
    "--stage-glow": "rgba(255, 79, 163, 0.42)",
  };

  return randomTheme;
}

export const themes: Theme[] = [
  vintageCream,
  hexbloopDusk,
  terminalDusk,
  risoClash,
  cyberMint,
];

export const asciifierThemeConfig: ThemeSystemConfig = {
  themes,
  defaultTheme: "VINTAGE CREAM",
  storageKey: "asciifier-theme",
  randomEnabled: true,
  cssPrefix: "--color",
};
