/**
 * 🎨 Shared Constants
 *
 * Common constants used across components to avoid duplication.
 */

export const COLOR_EFFECTS = [
  { name: "Terminal", value: "none" },
  { name: "Matrix", value: "matrix" },
  { name: "Rainbow", value: "rainbow" },
  { name: "Fire", value: "fire" },
  { name: "Sunrise", value: "sunrise" },
  { name: "Unicorn", value: "unicorn" },
  { name: "Vaporwave", value: "vaporwave" },
  { name: "Cyberpunk", value: "cyberpunk" },
  { name: "Ocean", value: "ocean" },
  { name: "Ice", value: "ice" },
  { name: "Gold", value: "gold" },
  { name: "Candy", value: "candy" },
];

export const VISUAL_EFFECTS = [
  { name: "Hexglow", value: "hexglow" },
  { name: "None", value: "none" },
  { name: "Neon", value: "neon" },
  { name: "Chroma", value: "glitch" },
  { name: "Thermal", value: "thermal" },
  { name: "Hologram", value: "hologram" },
  { name: "CRT", value: "retro" },
];

export interface GalleryCategoryConfig {
  name: string;
  value: string;
  sourceUrl: string;
  archiveLabel: string;
}

export const ASCII_MUSEUM_CATEGORIES: GalleryCategoryConfig[] = [
  {
    name: "All",
    value: "all",
    sourceUrl: "https://www.asciiart.eu/",
    archiveLabel: "ASCII Art Archive",
  },
  {
    name: "Dragons & Myth",
    value: "mythology/dragons",
    sourceUrl: "https://www.asciiart.eu/mythology/dragons",
    archiveLabel: "ASCII Art Archive · Dragons",
  },
  {
    name: "Sci-Fi & Space",
    value: "space",
    sourceUrl: "https://www.asciiart.eu/space",
    archiveLabel: "Christopher Johnson Collection · Space",
  },
  {
    name: "Retro Tech",
    value: "computers",
    sourceUrl: "https://www.asciiart.eu/computers",
    archiveLabel: "textfiles.com · BBS & Tech",
  },
  {
    name: "Creatures",
    value: "animals/creatures",
    sourceUrl: "https://www.asciiart.eu/animals",
    archiveLabel: "ASCII Art Archive · Creatures",
  },
  {
    name: "Surreal & BBS",
    value: "art-and-design",
    sourceUrl: "https://www.asciiart.eu/art-and-design",
    archiveLabel: "Demoscene & Usenet Archive",
  },
];
