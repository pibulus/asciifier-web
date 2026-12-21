// ===================================================================
// ANSI & THEDRAW (.TDF) ENGINE + MULTI-FORMAT EXPORTERS
// ===================================================================
// Client-side full-color ANSI cell engine supporting:
// 1. Real TheDraw (.TDF) binary font parser (CP437 + 16-color CGA attrs)
// 2. Six built-in native full-color BBS / ANSI block-art fonts
// 3. Vibrant palette colorizer for any FIGlet or ASCII art
// 4. Multi-format exporters: Plain, HTML, Discord ```ansi, Bash, Python

import { escapeHtml } from "./html.ts";

export interface AnsiCell {
  char: string;
  fg?: string; // #RRGGBB
  bg?: string; // #RRGGBB
  bold?: boolean;
}

export interface AnsiArtGrid {
  cells: AnsiCell[][];
  plain: string;
  width: number;
  height: number;
  hasNativeColor: boolean;
}

export type PaletteId =
  | "original"
  | "asciifier"
  | "softstack-neon"
  | "sunset"
  | "cyber"
  | "toxic"
  | "vapor"
  | "chrome"
  | "fire"
  | "amber"
  | "mono";

export interface AnsiPalette {
  id: PaletteId;
  name: string;
  shortName: string;
  stops: string[]; // Top-to-bottom or diagonal color stops (#RRGGBB)
  glow: string; // Subtle CRT phosphor glow color
  swatch: string; // CSS gradient for UI pill
  mode?: "vertical" | "diagonal" | "chrome" | "solid";
  bgTint?: string; // Optional subtle ANSI cell background accent for block fonts
}

export const ANSI_PALETTES: AnsiPalette[] = [
  {
    id: "original",
    name: "Original",
    shortName: "Orig",
    stops: ["#2BFF88", "#00E572", "#00B85A"],
    glow: "rgba(43, 255, 136, 0.45)",
    swatch: "linear-gradient(135deg, #2BFF88 0%, #38F2FF 100%)",
    mode: "vertical",
  },
  {
    id: "asciifier",
    name: "ASCIIFIER Sunset",
    shortName: "Asciifier",
    stops: ["#FFB482", "#FF8E90", "#FF6B9D", "#DC70B1", "#9E7AD6"],
    glow: "rgba(255, 107, 157, 0.52)",
    swatch: "linear-gradient(135deg, #FFB482 0%, #FF6B9D 55%, #9E7AD6 100%)",
    mode: "vertical",
    bgTint: "#201024",
  },
  {
    id: "softstack-neon",
    name: "SoftStack Neon",
    shortName: "Neon",
    stops: ["#FF4FA3", "#D96BFF", "#6E9BFF", "#38F2FF"],
    glow: "rgba(255, 79, 163, 0.55)",
    swatch: "linear-gradient(135deg, #FF4FA3 0%, #C06BFF 50%, #38F2FF 100%)",
    mode: "diagonal",
    bgTint: "#240B29",
  },
  {
    id: "sunset",
    name: "Sunset",
    shortName: "Sunset",
    stops: ["#FFE45E", "#FFA630", "#FF5E5B", "#FF2E88"],
    glow: "rgba(255, 130, 67, 0.5)",
    swatch: "linear-gradient(135deg, #FFE45E 0%, #FF7B39 55%, #FF2E88 100%)",
    mode: "vertical",
    bgTint: "#2A0E16",
  },
  {
    id: "cyber",
    name: "Cyber",
    shortName: "Cyber",
    stops: ["#66FFFF", "#29C5FF", "#587BFF", "#D946EF"],
    glow: "rgba(41, 197, 255, 0.55)",
    swatch: "linear-gradient(135deg, #66FFFF 0%, #587BFF 55%, #D946EF 100%)",
    mode: "vertical",
    bgTint: "#0D1633",
  },
  {
    id: "toxic",
    name: "Toxic",
    shortName: "Toxic",
    stops: ["#E4FF45", "#6BFF4F", "#00E676", "#00A86B"],
    glow: "rgba(107, 255, 79, 0.5)",
    swatch: "linear-gradient(135deg, #E4FF45 0%, #00E676 100%)",
    mode: "vertical",
    bgTint: "#0B2412",
  },
  {
    id: "vapor",
    name: "Vapor",
    shortName: "Vapor",
    stops: ["#FFB3E6", "#D49BFF", "#7BD8FF", "#6BF7E4"],
    glow: "rgba(212, 155, 255, 0.5)",
    swatch: "linear-gradient(135deg, #FF7AD9 0%, #B794F4 50%, #6BF7E4 100%)",
    mode: "diagonal",
    bgTint: "#1E1230",
  },
  {
    id: "chrome",
    name: "Chrome",
    shortName: "Chrome",
    stops: ["#FFFFFF", "#BEE3FF", "#6B8DD6", "#2B3A67", "#FF9AD5", "#FFE6F7"],
    glow: "rgba(190, 227, 255, 0.5)",
    swatch:
      "linear-gradient(180deg, #FFFFFF 0%, #7FA8F8 45%, #30427A 55%, #FF9AD5 100%)",
    mode: "chrome",
    bgTint: "#111626",
  },
  {
    id: "fire",
    name: "Fire",
    shortName: "Fire",
    stops: ["#FFF689", "#FFC13B", "#FF6B1A", "#FF2947"],
    glow: "rgba(255, 107, 26, 0.55)",
    swatch: "linear-gradient(180deg, #FFF689 0%, #FF6B1A 55%, #FF2947 100%)",
    mode: "vertical",
    bgTint: "#2B0C0C",
  },
  {
    id: "amber",
    name: "Amber CRT",
    shortName: "Amber",
    stops: ["#FFE27A", "#FFB000", "#E67E00"],
    glow: "rgba(255, 176, 0, 0.5)",
    swatch: "linear-gradient(135deg, #FFE27A 0%, #FFB000 60%, #E67E00 100%)",
    mode: "vertical",
  },
  {
    id: "mono",
    name: "Phosphor",
    shortName: "Mono",
    stops: ["#2BFF88"],
    glow: "rgba(43, 255, 136, 0.4)",
    swatch: "linear-gradient(135deg, #2BFF88 0%, #17B864 100%)",
    mode: "solid",
  },
];

export const PALETTE_MAP: Record<PaletteId, AnsiPalette> = Object.fromEntries(
  ANSI_PALETTES.map((p) => [p.id, p]),
) as Record<PaletteId, AnsiPalette>;

export type BorderStyleId =
  | "none"
  | "single"
  | "double"
  | "round"
  | "block"
  | "stars";

export const BORDER_OPTIONS: { name: string; value: BorderStyleId }[] = [
  { name: "None", value: "none" },
  { name: "Single", value: "single" },
  { name: "Double", value: "double" },
  { name: "Round", value: "round" },
  { name: "Block", value: "block" },
  { name: "Stars", value: "stars" },
];

// ===================================================================
// COLOR MATH HELPERS
// ===================================================================

interface Rgb {
  r: number;
  g: number;
  b: number;
}

export function hexToRgb(hex: string): Rgb {
  const clean = hex.replace("#", "");
  const full = clean.length === 3
    ? clean.split("").map((c) => c + c).join("")
    : clean.padEnd(6, "0").slice(0, 6);
  const num = parseInt(full, 16);
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

export function rgbToHex({ r, g, b }: Rgb): string {
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  return (
    "#" +
    [clamp(r), clamp(g), clamp(b)]
      .map((v) => v.toString(16).padStart(2, "0"))
      .join("")
      .toUpperCase()
  );
}

export function sampleGradient(stops: string[], t: number): string {
  if (stops.length === 0) return "#2BFF88";
  if (stops.length === 1) return stops[0];
  const clamped = Math.max(0, Math.min(1, t));
  const scaled = clamped * (stops.length - 1);
  const idx = Math.min(stops.length - 2, Math.floor(scaled));
  const localT = scaled - idx;
  const a = hexToRgb(stops[idx]);
  const b = hexToRgb(stops[idx + 1]);
  return rgbToHex({
    r: a.r + (b.r - a.r) * localT,
    g: a.g + (b.g - a.g) * localT,
    b: a.b + (b.b - a.b) * localT,
  });
}

function mixHex(hexA: string, hexB: string, ratio: number): string {
  const a = hexToRgb(hexA);
  const b = hexToRgb(hexB);
  const t = Math.max(0, Math.min(1, ratio));
  return rgbToHex({
    r: a.r + (b.r - a.r) * t,
    g: a.g + (b.g - a.g) * t,
    b: a.b + (b.b - a.b) * t,
  });
}

// ===================================================================
// CP437 + CGA 16-COLOR PALETTE (FOR REAL THEDRAW .TDF FONTS)
// ===================================================================

const CGA_16_HEX = [
  "#0C0D12", // 0 Black
  "#1D4ED8", // 1 Blue
  "#16A34A", // 2 Green
  "#0891B2", // 3 Cyan
  "#DC2626", // 4 Red
  "#C026D3", // 5 Magenta
  "#CA8A04", // 6 Brown / Ochre
  "#D4D4D8", // 7 Light Gray
  "#52525B", // 8 Dark Gray
  "#60A5FA", // 9 Bright Blue
  "#4ADE80", // 10 Bright Green
  "#22D3EE", // 11 Bright Cyan
  "#FB7185", // 12 Bright Red
  "#F472B6", // 13 Bright Magenta
  "#FDE047", // 14 Yellow
  "#FFFFFF", // 15 White
];

// CP437 high-byte (128..255) to Unicode table for authentic BBS box/block art
const CP437_HIGH = "ÇüéâäàåçêëèïîìÄÅÉæÆôöòûùÿÖÜ¢£¥₧ƒáíóúñÑªº¿⌐¬½¼¡«»" +
  "░▒▓│┤╡╢╖╕╣║╗╝╜╛┐└┴┬├─┼╞╟╚╔╩╦╠═╬╧╨╤╥╙╘╒╓╫╪┘┌" +
  "█▄▌▐▀αßΓπΣσµτΦΘΩδ∞φε∩≡±≥≤⌠⌡÷≈°∙·√ⁿ²■ ";

function cp437ToChar(byte: number): string {
  if (byte < 32) return " ";
  if (byte < 127) return String.fromCharCode(byte);
  if (byte === 127) return "⌂";
  return CP437_HIGH[byte - 128] ?? " ";
}

export interface ParsedTdfFont {
  name: string;
  fontType: 0 | 1 | 2; // 0 = Outline, 1 = Block, 2 = Color
  letterSpacing: number;
  glyphs: Map<string, AnsiCell[][]>;
}

const TDF_MAGIC = "\x13TheDraw FONTS file\x1a";

/**
 * Parse a classic TheDraw (.TDF) binary font file (first font in bundle).
 * Supports Color (type 2), Block (type 1), and Outline (type 0) fonts.
 */
export function parseTdfFont(bytes: Uint8Array): ParsedTdfFont {
  if (bytes.length < 240) {
    throw new Error("Invalid .TDF file: too short");
  }

  let magic = "";
  for (let i = 0; i < 20; i++) {
    magic += String.fromCharCode(bytes[i]);
  }
  if (magic !== TDF_MAGIC) {
    throw new Error("Invalid .TDF header signature");
  }

  // First font entry starts at byte 20 with 4-byte marker 0x55 0xAA 0x00 0xFF
  let offset = 20;
  if (
    bytes[offset] === 0x55 &&
    bytes[offset + 1] === 0xaa &&
    bytes[offset + 2] === 0x00 &&
    bytes[offset + 3] === 0xff
  ) {
    offset += 4;
  }

  const nameLen = Math.min(12, bytes[offset]);
  offset += 1;
  let name = "";
  for (let i = 0; i < nameLen; i++) {
    const ch = bytes[offset + i];
    if (ch >= 32 && ch < 127) name += String.fromCharCode(ch);
  }
  offset += 12; // 12-byte fixed name field
  offset += 4; // 4 reserved bytes

  const rawType = bytes[offset++];
  const fontType =
    (rawType === 0 || rawType === 1 || rawType === 2 ? rawType : 2) as
      | 0
      | 1
      | 2;
  const letterSpacing = bytes[offset++];
  const blockSize = bytes[offset] | (bytes[offset + 1] << 8);
  offset += 2;

  // 94 16-bit character offsets for ASCII 33 ('!') through 126 ('~')
  const charOffsets: number[] = [];
  for (let i = 0; i < 94; i++) {
    const val = bytes[offset] | (bytes[offset + 1] << 8);
    charOffsets.push(val);
    offset += 2;
  }

  const dataStart = offset;
  const dataEnd = Math.min(bytes.length, dataStart + blockSize);
  const glyphs = new Map<string, AnsiCell[][]>();

  for (let i = 0; i < 94; i++) {
    const relOffset = charOffsets[i];
    if (relOffset === 0xffff) continue;
    let ptr = dataStart + relOffset;
    if (ptr + 2 >= dataEnd) continue;

    const maxWidth = bytes[ptr++];
    const maxHeight = bytes[ptr++];
    if (maxWidth === 0 || maxHeight === 0 || maxWidth > 40 || maxHeight > 20) {
      continue;
    }

    const rows: AnsiCell[][] = [];
    let currentRow: AnsiCell[] = [];

    while (ptr < dataEnd && rows.length < maxHeight) {
      const b = bytes[ptr++];
      if (b === 0) {
        break; // End of glyph
      }
      if (b === 13) {
        while (currentRow.length < maxWidth) currentRow.push({ char: " " });
        rows.push(currentRow);
        currentRow = [];
        continue;
      }

      if (fontType === 2) {
        // Color font: char byte + attribute byte
        if (ptr >= dataEnd) break;
        const attr = bytes[ptr++];
        const fgIdx = attr & 0x0f;
        const bgIdx = (attr >> 4) & 0x07;
        const char = cp437ToChar(b);
        currentRow.push({
          char,
          fg: char === " " && bgIdx === 0 ? undefined : CGA_16_HEX[fgIdx],
          bg: bgIdx > 0 ? CGA_16_HEX[bgIdx] : undefined,
          bold: fgIdx >= 8,
        });
      } else {
        // Block or outline font: single char byte
        const char = cp437ToChar(b);
        currentRow.push({ char });
      }
    }

    if (currentRow.length > 0 && rows.length < maxHeight) {
      while (currentRow.length < maxWidth) currentRow.push({ char: " " });
      rows.push(currentRow);
    }

    if (rows.length > 0) {
      const ch = String.fromCharCode(33 + i);
      glyphs.set(ch, rows);
    }
  }

  return {
    name: name.trim() || "Custom TDF",
    fontType,
    letterSpacing: Math.min(4, letterSpacing),
    glyphs,
  };
}

export function renderTdfFont(
  font: ParsedTdfFont,
  text: string,
  paletteId: PaletteId = "original",
): AnsiArtGrid {
  const input = (text || "ASCII").slice(0, 32);
  const sampleGlyph = font.glyphs.values().next().value;
  const maxHeight = sampleGlyph ? sampleGlyph.length : 5;
  const rows: AnsiCell[][] = Array.from({ length: maxHeight }, () => []);
  const spaceGap = Math.max(1, font.letterSpacing);

  for (const rawCh of input) {
    if (rawCh === " ") {
      for (let r = 0; r < maxHeight; r++) {
        for (let s = 0; s < 3; s++) rows[r].push({ char: " " });
      }
      continue;
    }

    const glyph = font.glyphs.get(rawCh) ||
      font.glyphs.get(rawCh.toUpperCase()) ||
      font.glyphs.get(rawCh.toLowerCase());

    if (!glyph) {
      for (let r = 0; r < maxHeight; r++) {
        rows[r].push({ char: r === Math.floor(maxHeight / 2) ? rawCh : " " });
        rows[r].push({ char: " " });
      }
      continue;
    }

    const gw = Math.max(1, ...glyph.map((row) => row.length));
    for (let r = 0; r < maxHeight; r++) {
      const gRow = glyph[r] || [];
      for (let c = 0; c < gw; c++) {
        rows[r].push(gRow[c] ?? { char: " " });
      }
      for (let s = 0; s < spaceGap; s++) {
        rows[r].push({ char: " " });
      }
    }
  }

  const grid = finalizeGrid(rows, font.fontType === 2);
  if (paletteId !== "original") {
    return recolorGrid(grid, paletteId);
  }
  return font.fontType === 2 ? grid : recolorGrid(grid, "original");
}

// ===================================================================
// NATIVE FULL-COLOR ANSI / BBS BLOCK-ART FONTS (THEDRAW STYLE)
// ===================================================================
// Crisp 5x5 bitmap skeleton shaded into 6 distinct CP437 full-color
// ANSI styles with authentic highlights, bevels, scanlines & shadows.

const BITMAP_5X5: Record<string, string[]> = {
  A: ["01110", "10001", "11111", "10001", "10001"],
  B: ["11110", "10001", "11110", "10001", "11110"],
  C: ["01111", "10000", "10000", "10000", "01111"],
  D: ["11110", "10001", "10001", "10001", "11110"],
  E: ["11111", "10000", "11110", "10000", "11111"],
  F: ["11111", "10000", "11110", "10000", "10000"],
  G: ["01111", "10000", "10111", "10001", "01110"],
  H: ["10001", "10001", "11111", "10001", "10001"],
  I: ["11111", "00100", "00100", "00100", "11111"],
  J: ["00111", "00010", "00010", "10010", "01100"],
  K: ["10001", "10010", "11100", "10010", "10001"],
  L: ["10000", "10000", "10000", "10000", "11111"],
  M: ["10001", "11011", "10101", "10001", "10001"],
  N: ["10001", "11001", "10101", "10011", "10001"],
  O: ["01110", "10001", "10001", "10001", "01110"],
  P: ["11110", "10001", "11110", "10000", "10000"],
  Q: ["01110", "10001", "10101", "10010", "01101"],
  R: ["11110", "10001", "11110", "10010", "10001"],
  S: ["01111", "10000", "01110", "00001", "11110"],
  T: ["11111", "00100", "00100", "00100", "00100"],
  U: ["10001", "10001", "10001", "10001", "01110"],
  V: ["10001", "10001", "10001", "01010", "00100"],
  W: ["10001", "10001", "10101", "11011", "10001"],
  X: ["10001", "01010", "00100", "01010", "10001"],
  Y: ["10001", "01010", "00100", "00100", "00100"],
  Z: ["11111", "00010", "00100", "01000", "11111"],
  "0": ["01110", "10011", "10101", "11001", "01110"],
  "1": ["00100", "01100", "00100", "00100", "01110"],
  "2": ["01110", "10001", "00110", "01000", "11111"],
  "3": ["11110", "00001", "01110", "00001", "11110"],
  "4": ["10010", "10010", "11111", "00010", "00010"],
  "5": ["11111", "10000", "11110", "00001", "11110"],
  "6": ["01110", "10000", "11110", "10001", "01110"],
  "7": ["11111", "00001", "00010", "00100", "00100"],
  "8": ["01110", "10001", "01110", "10001", "01110"],
  "9": ["01110", "10001", "01111", "00001", "01110"],
  "!": ["00100", "00100", "00100", "00000", "00100"],
  "?": ["01110", "10001", "00110", "00000", "00100"],
  ".": ["00000", "00000", "00000", "00000", "00100"],
  ",": ["00000", "00000", "00000", "00100", "01000"],
  "-": ["00000", "00000", "11111", "00000", "00000"],
  "_": ["00000", "00000", "00000", "00000", "11111"],
  ":": ["00000", "00100", "00000", "00100", "00000"],
  "/": ["00001", "00010", "00100", "01000", "10000"],
  "+": ["00000", "00100", "01110", "00100", "00000"],
  "*": ["10101", "01110", "11111", "01110", "10101"],
  "#": ["01010", "11111", "01010", "11111", "01010"],
  "@": ["01110", "10111", "10101", "10000", "01110"],
  "&": ["01100", "10010", "01101", "10010", "01101"],
  "(": ["00010", "00100", "00100", "00100", "00010"],
  ")": ["01000", "00100", "00100", "00100", "01000"],
  " ": ["000", "000", "000", "000", "000"],
};

export type NativeAnsiStyleId =
  | "ansi-no-delay"
  | "ansi-braindmg"
  | "ansi-neon-slab"
  | "ansi-cyber-grid"
  | "ansi-toxic-melt"
  | "ansi-chrome-wave";

interface NativeAnsiStyleConfig {
  id: NativeAnsiStyleId;
  name: string;
  defaultPalette: PaletteId;
  scaleX: number;
  shadow: boolean;
  shadowChar: string;
  rowGlyphs: string[]; // 5 rows from top to bottom
  highlightRow?: number;
  useCellBg?: boolean;
  slant?: number;
}

const NATIVE_ANSI_CONFIGS: Record<NativeAnsiStyleId, NativeAnsiStyleConfig> = {
  "ansi-no-delay": {
    id: "ansi-no-delay",
    name: "No Delay ANSI",
    defaultPalette: "sunset",
    scaleX: 2,
    shadow: true,
    shadowChar: "▒",
    rowGlyphs: ["▀", "█", "█", "▓", "▄"],
    highlightRow: 0,
    useCellBg: true,
  },
  "ansi-braindmg": {
    id: "ansi-braindmg",
    name: "BrainDmg ANSI",
    defaultPalette: "cyber",
    scaleX: 2,
    shadow: true,
    shadowChar: "░",
    rowGlyphs: ["█", "▓", "█", "▓", "▀"],
    highlightRow: 1,
    useCellBg: true,
  },
  "ansi-neon-slab": {
    id: "ansi-neon-slab",
    name: "Neon Slab ANSI",
    defaultPalette: "softstack-neon",
    scaleX: 2,
    shadow: true,
    shadowChar: "▓",
    rowGlyphs: ["█", "█", "▓", "█", "▀"],
    highlightRow: 0,
    useCellBg: false,
  },
  "ansi-cyber-grid": {
    id: "ansi-cyber-grid",
    name: "Cyber Grid ANSI",
    defaultPalette: "vapor",
    scaleX: 2,
    shadow: true,
    shadowChar: "░",
    rowGlyphs: ["▀", "▓", "▒", "▓", "▄"],
    highlightRow: 0,
    useCellBg: true,
    slant: 1,
  },
  "ansi-toxic-melt": {
    id: "ansi-toxic-melt",
    name: "Toxic Melt ANSI",
    defaultPalette: "toxic",
    scaleX: 2,
    shadow: true,
    shadowChar: "░",
    rowGlyphs: ["█", "█", "▓", "▒", "░"],
    highlightRow: 0,
    useCellBg: true,
  },
  "ansi-chrome-wave": {
    id: "ansi-chrome-wave",
    name: "Chrome Wave ANSI",
    defaultPalette: "chrome",
    scaleX: 2,
    shadow: true,
    shadowChar: "▒",
    rowGlyphs: ["▄", "█", "▓", "█", "▀"],
    highlightRow: 2,
    useCellBg: true,
  },
};

export function renderNativeAnsiFont(
  styleId: NativeAnsiStyleId,
  text: string,
  paletteOverride: PaletteId = "original",
): AnsiArtGrid {
  const cfg = NATIVE_ANSI_CONFIGS[styleId] ||
    NATIVE_ANSI_CONFIGS["ansi-no-delay"];
  const effectivePalette = paletteOverride === "original"
    ? PALETTE_MAP[cfg.defaultPalette]
    : PALETTE_MAP[paletteOverride];

  const clean = (text || "ASCII").toUpperCase().slice(0, 32);
  const totalRows = cfg.shadow ? 6 : 5;
  const slantOffset = cfg.slant ?? 0;

  // Build boolean mask first (height 5, expanded horizontally by scaleX)
  const mask: number[][] = Array.from({ length: 5 }, () => []);
  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    const bmp = BITMAP_5X5[ch] ?? BITMAP_5X5["?"];
    const cols = bmp[0].length;
    for (let r = 0; r < 5; r++) {
      for (let c = 0; c < cols; c++) {
        const bit = bmp[r][c] === "1" ? 1 : 0;
        for (let sx = 0; sx < cfg.scaleX; sx++) {
          mask[r].push(bit);
        }
      }
      // 1-col gap between letters
      mask[r].push(0);
    }
  }

  const baseWidth = Math.max(1, mask[0]?.length ?? 1);
  const fullWidth = baseWidth + (cfg.shadow ? 1 : 0) + slantOffset * 4;
  const cells: AnsiCell[][] = Array.from(
    { length: totalRows },
    () => Array.from({ length: fullWidth }, () => ({ char: " " })),
  );

  const stops = effectivePalette.stops;
  const bgTint = cfg.useCellBg ? effectivePalette.bgTint : undefined;

  // Pass 1: Drop shadow (offset +1, +1)
  if (cfg.shadow) {
    for (let r = 0; r < 5; r++) {
      const shift = slantOffset * (4 - r);
      const t = (r + 1) / totalRows;
      const shadowColor = mixHex(sampleGradient(stops, t), "#0A0A12", 0.52);
      for (let c = 0; c < baseWidth; c++) {
        if (mask[r][c]) {
          const tx = c + shift + 1;
          const ty = r + 1;
          if (ty < totalRows && tx < fullWidth) {
            cells[ty][tx] = {
              char: cfg.shadowChar,
              fg: shadowColor,
            };
          }
        }
      }
    }
  }

  // Pass 2: Main shaded CP437 blocks with highlights + optional ANSI cell background
  for (let r = 0; r < 5; r++) {
    const shift = slantOffset * (4 - r);
    for (let c = 0; c < baseWidth; c++) {
      if (!mask[r][c]) continue;
      const tx = c + shift;
      const t = effectivePalette.mode === "diagonal"
        ? (r / 5) * 0.65 + (tx / Math.max(1, fullWidth)) * 0.35
        : r / 4;

      let fg = sampleGradient(stops, t);
      const isTopEdge = r === 0 || !mask[r - 1]?.[c];
      const isHighlight = r === cfg.highlightRow ||
        (styleId === "ansi-braindmg" && (c % 4 === 0) && r === 1);

      if (isHighlight || (isTopEdge && styleId === "ansi-chrome-wave")) {
        fg = mixHex(fg, "#FFFFFF", 0.42);
      }

      // Pick authentic half-block / shaded glyph based on neighbor geometry
      let char = cfg.rowGlyphs[r] ?? "█";
      if (styleId === "ansi-no-delay") {
        const hasAbove = r > 0 && Boolean(mask[r - 1][c]);
        const hasBelow = r < 4 && Boolean(mask[r + 1][c]);
        if (!hasAbove && hasBelow) char = "▄";
        else if (hasAbove && !hasBelow) char = "▀";
        else char = r % 2 === 0 ? "█" : "▓";
      } else if (styleId === "ansi-braindmg") {
        char = isHighlight ? "▒" : (r % 2 === 0 ? "█" : "▓");
      }

      cells[r][tx] = {
        char,
        fg,
        bg: bgTint && char !== "█" ? bgTint : undefined,
        bold: r <= 1,
      };
    }
  }

  return finalizeGrid(cells, true);
}

// ===================================================================
// BORDER & COLORIZER FOR ANY ASCII / FIGLET OUTPUT
// ===================================================================

const BORDER_CHARS: Record<
  Exclude<BorderStyleId, "none">,
  { tl: string; tr: string; bl: string; br: string; h: string; v: string }
> = {
  single: { tl: "┌", tr: "┐", bl: "└", br: "┘", h: "─", v: "│" },
  double: { tl: "╔", tr: "╗", bl: "╚", br: "╝", h: "═", v: "║" },
  round: { tl: "╭", tr: "╮", bl: "╰", br: "╯", h: "─", v: "│" },
  block: { tl: "█", tr: "█", bl: "█", br: "█", h: "▀", v: "█" },
  stars: { tl: "✦", tr: "✦", bl: "✦", br: "✦", h: "─", v: "│" },
};

export function applyBorderToText(
  text: string,
  borderStyle: BorderStyleId,
): string {
  if (!text || borderStyle === "none") return text;
  const lines = normalizeLines(text);
  if (lines.length === 0) return text;
  const maxWidth = Math.max(1, ...lines.map((l) => l.length));
  const b = BORDER_CHARS[borderStyle];
  const bar = b.h.repeat(maxWidth + 2);
  return [
    `${b.tl}${bar}${b.tr}`,
    ...lines.map((l) => `${b.v} ${l.padEnd(maxWidth, " ")} ${b.v}`),
    `${b.bl}${bar}${b.br}`,
  ].join("\n");
}

export function applyBorderToGrid(
  grid: AnsiArtGrid,
  borderStyle: BorderStyleId,
  paletteId: PaletteId,
): AnsiArtGrid {
  if (borderStyle === "none" || grid.cells.length === 0) return grid;
  const b = BORDER_CHARS[borderStyle];
  const pal = PALETTE_MAP[paletteId] ?? PALETTE_MAP.original;
  const topColor = pal.stops[0] ?? "#2BFF88";
  const botColor = pal.stops[pal.stops.length - 1] ?? topColor;
  const innerW = grid.width;

  const topRow: AnsiCell[] = [
    { char: b.tl, fg: topColor },
    ...Array.from({ length: innerW + 2 }, (_, i) => ({
      char: b.h,
      fg: sampleGradient(pal.stops, i / Math.max(1, innerW + 2)),
    })),
    { char: b.tr, fg: botColor },
  ];

  const botRow: AnsiCell[] = [
    { char: b.bl, fg: topColor },
    ...Array.from({ length: innerW + 2 }, (_, i) => ({
      char: b.h,
      fg: sampleGradient(pal.stops, i / Math.max(1, innerW + 2)),
    })),
    { char: b.br, fg: botColor },
  ];

  const midRows: AnsiCell[][] = grid.cells.map((row, y) => {
    const edgeColor = sampleGradient(
      pal.stops,
      y / Math.max(1, grid.cells.length - 1),
    );
    const padded: AnsiCell[] = [...row];
    while (padded.length < innerW) padded.push({ char: " " });
    return [
      { char: b.v, fg: edgeColor },
      { char: " " },
      ...padded,
      { char: " " },
      { char: b.v, fg: edgeColor },
    ];
  });

  return finalizeGrid([topRow, ...midRows, botRow], grid.hasNativeColor);
}

export function colorizeTextToGrid(
  rawText: string,
  paletteId: PaletteId = "original",
  borderStyle: BorderStyleId = "none",
): AnsiArtGrid {
  const bordered = applyBorderToText(rawText, borderStyle);
  const lines = normalizeLines(bordered);
  if (lines.length === 0) {
    return { cells: [], plain: "", width: 0, height: 0, hasNativeColor: false };
  }

  const pal = PALETTE_MAP[paletteId] ?? PALETTE_MAP.original;
  const width = Math.max(1, ...lines.map((l) => l.length));
  const height = lines.length;

  const cells: AnsiCell[][] = lines.map((line, y) => {
    const row: AnsiCell[] = [];
    for (let x = 0; x < line.length; x++) {
      const char = line[x];
      if (char === " ") {
        row.push({ char: " " });
        continue;
      }

      let t = height > 1 ? y / (height - 1) : 0.5;
      if (pal.mode === "diagonal") {
        t = (y / Math.max(1, height)) * 0.55 + (x / Math.max(1, width)) * 0.45;
      } else if (pal.mode === "solid") {
        t = 0;
      }

      const fg = sampleGradient(pal.stops, t);
      row.push({ char, fg });
    }
    return row;
  });

  return finalizeGrid(cells, paletteId !== "mono" && paletteId !== "original");
}

export function recolorGrid(
  grid: AnsiArtGrid,
  paletteId: PaletteId,
): AnsiArtGrid {
  const pal = PALETTE_MAP[paletteId] ?? PALETTE_MAP.original;
  const height = Math.max(1, grid.cells.length);
  const width = Math.max(1, grid.width);

  const cells: AnsiCell[][] = grid.cells.map((row, y) =>
    row.map((cell, x) => {
      if (cell.char === " " && !cell.bg) return { char: " " };
      let t = height > 1 ? y / (height - 1) : 0.5;
      if (pal.mode === "diagonal") {
        t = (y / height) * 0.55 + (x / width) * 0.45;
      } else if (pal.mode === "solid") {
        t = 0;
      }
      let fg = sampleGradient(pal.stops, t);
      if (cell.bold && pal.mode !== "solid") {
        fg = mixHex(fg, "#FFFFFF", 0.22);
      }
      if (cell.char === "░" || cell.char === "▒") {
        fg = mixHex(fg, "#12101A", 0.35);
      }
      return {
        char: cell.char,
        fg,
        bg: cell.bg && pal.bgTint ? pal.bgTint : undefined,
        bold: cell.bold,
      };
    })
  );

  return finalizeGrid(cells, true);
}

function normalizeLines(text: string): string[] {
  const raw = text.replace(/\r/g, "").split("\n");
  while (raw.length > 0 && raw[0].trim() === "") raw.shift();
  while (raw.length > 0 && raw[raw.length - 1].trim() === "") raw.pop();
  return raw.map((l) => l.trimEnd());
}

function finalizeGrid(
  rows: AnsiCell[][],
  hasNativeColor: boolean,
): AnsiArtGrid {
  // Trim trailing empty columns per row and leading/trailing empty rows
  const trimmed = rows.map((row) => {
    let end = row.length;
    while (end > 0 && row[end - 1].char === " " && !row[end - 1].bg) end--;
    return row.slice(0, end);
  });
  while (trimmed.length > 0 && trimmed[0].length === 0) trimmed.shift();
  while (trimmed.length > 0 && trimmed[trimmed.length - 1].length === 0) {
    trimmed.pop();
  }

  const plain = trimmed
    .map((r) => r.map((c) => c.char).join(""))
    .join("\n");
  const width = trimmed.reduce((m, r) => Math.max(m, r.length), 0);
  return {
    cells: trimmed,
    plain,
    width,
    height: trimmed.length,
    hasNativeColor,
  };
}

// ===================================================================
// HTML RENDERER (COALESCED SPAN RUNS FOR FAST DOM)
// ===================================================================

export function gridToHtml(grid: AnsiArtGrid): string {
  if (grid.cells.length === 0) return "";
  return grid.cells
    .map((row) => {
      let out = "";
      let runKey = "";
      let runFg: string | undefined;
      let runBg: string | undefined;
      let runBold = false;
      let runText = "";

      const flush = () => {
        if (!runText) return;
        const escaped = escapeHtml(runText);
        if (!runFg && !runBg) {
          out += escaped;
        } else {
          const styles: string[] = [];
          if (runFg) styles.push(`color:${runFg}`);
          if (runBg) styles.push(`background-color:${runBg}`);
          if (runBold) styles.push("font-weight:900");
          out += `<span style="${styles.join(";")}">${escaped}</span>`;
        }
        runText = "";
      };

      for (const cell of row) {
        // Plain space with no bg extends current run if no bg is set
        if (cell.char === " " && !cell.bg && !runBg) {
          runText += " ";
          continue;
        }
        const key = `${cell.fg ?? ""}|${cell.bg ?? ""}|${cell.bold ? "1" : ""}`;
        if (key !== runKey) {
          flush();
          runKey = key;
          runFg = cell.fg;
          runBg = cell.bg;
          runBold = Boolean(cell.bold);
        }
        runText += cell.char;
      }
      flush();
      return out;
    })
    .join("\n");
}

export function gridToStandaloneHtml(
  grid: AnsiArtGrid,
  title = "ASCIIFIER Art",
): string {
  const inner = gridToHtml(grid);
  return `<pre aria-label="${
    escapeHtml(title)
  }" style="display:inline-block;margin:0;padding:16px 20px;background:#0d0b14;color:#2bff88;border-radius:12px;font-family:'JetBrains Mono','Fira Code',Menlo,Consolas,monospace;font-size:13px;line-height:1.18;white-space:pre;letter-spacing:0;">${inner}</pre>`;
}

/**
 * Pick an email-safe monospace font size so wide ASCII art fits comfortably
 * inside Gmail / Apple Mail (~560px) compose columns without hard line-wrapping.
 */
export function computeEmailFontPx(cols: number): number {
  if (cols <= 48) return 12;
  if (cols <= 68) return 10;
  if (cols <= 88) return 8.5;
  if (cols <= 115) return 7;
  return 6;
}

/**
 * Render an AnsiArtGrid into bulletproof rich HTML for pasting directly into
 * Gmail, Apple Mail, Apple Notes, Google Docs, and Notion.
 * - Uses 100% inline styles (Gmail strips <style> tags and CSS classes)
 * - Locks every space as &#160; (NBSP) so editors never collapse ASCII alignment
 * - Auto-scales monospace font-size to prevent email column wrapping
 * - Appends a clean trailing break so the cursor escapes the <pre> block
 */
export function gridToGmailHtml(
  grid: AnsiArtGrid,
  options: { mode?: "dark" | "light"; title?: string } = {},
): string {
  const mode = options.mode ?? "dark";
  const fontPx = computeEmailFontPx(grid.width);
  const fontStack =
    "'Courier New',Courier,Menlo,Consolas,'Liberation Mono',monospace";

  const lockSpaces = (escaped: string): string =>
    escaped.replaceAll(" ", "&#160;");

  const linesHtml = grid.cells.map((row) => {
    if (mode === "light") {
      const text = row.map((c) => c.char).join("");
      return lockSpaces(escapeHtml(text)) || "&#160;";
    }

    let out = "";
    let runKey = "";
    let runFg: string | undefined;
    let runBg: string | undefined;
    let runBold = false;
    let runText = "";

    const flush = () => {
      if (!runText) return;
      const locked = lockSpaces(escapeHtml(runText));
      if (!runFg && !runBg) {
        out += locked;
      } else {
        const styles: string[] = [];
        if (runFg) styles.push(`color:${runFg}`);
        if (runBg) styles.push(`background-color:${runBg}`);
        if (runBold) styles.push("font-weight:700");
        out += `<span style="${styles.join(";")}">${locked}</span>`;
      }
      runText = "";
    };

    for (const cell of row) {
      if (cell.char === " " && !cell.bg && !runBg) {
        runText += " ";
        continue;
      }
      const key = `${cell.fg ?? ""}|${cell.bg ?? ""}|${cell.bold ? "1" : ""}`;
      if (key !== runKey) {
        flush();
        runKey = key;
        runFg = cell.fg;
        runBg = cell.bg;
        runBold = Boolean(cell.bold);
      }
      runText += cell.char;
    }
    flush();
    return out || "&#160;";
  }).join("<br>");

  const labelAttr = options.title
    ? ` aria-label="${escapeHtml(options.title)}"`
    : "";

  const preStyle = mode === "light"
    ? `display:inline-block;margin:0;padding:4px 0;background:transparent;color:#1e1714;font-family:${fontStack};font-size:${fontPx}px;line-height:1.15;white-space:pre;letter-spacing:0;overflow-x:auto;max-width:100%;`
    : `display:inline-block;margin:0;padding:12px 16px;background-color:#0a0b0f;color:#fff7ee;border-radius:6px;font-family:${fontStack};font-size:${fontPx}px;line-height:1.15;white-space:pre;letter-spacing:0;overflow-x:auto;max-width:100%;`;

  return `<div><pre${labelAttr} style="${preStyle}">${linesHtml}</pre><div><br></div></div>`;
}

// ===================================================================
// DISCORD COLORED ANSI EXPORT (```ansi ... ```)
// ===================================================================
// Discord natively renders 8 ANSI foreground colors (30..37) + bold (1)
// inside ```ansi code blocks, up to 2,000 characters per message.

const DISCORD_ANSI_COLORS: Array<{ code: number; rgb: Rgb }> = [
  { code: 30, rgb: { r: 79, g: 84, b: 92 } }, // Gray
  { code: 31, rgb: { r: 220, g: 50, b: 47 } }, // Red
  { code: 32, rgb: { r: 133, g: 153, b: 0 } }, // Green
  { code: 33, rgb: { r: 181, g: 137, b: 0 } }, // Yellow
  { code: 34, rgb: { r: 38, g: 139, b: 210 } }, // Blue
  { code: 35, rgb: { r: 211, g: 54, b: 130 } }, // Pink / Magenta
  { code: 36, rgb: { r: 42, g: 161, b: 152 } }, // Cyan
  { code: 37, rgb: { r: 255, g: 255, b: 255 } }, // White
];

function nearestDiscordAnsiCode(hex: string): number {
  const target = hexToRgb(hex);
  let bestCode = 37;
  let bestDist = Infinity;
  for (const entry of DISCORD_ANSI_COLORS) {
    const dr = target.r - entry.rgb.r;
    const dg = target.g - entry.rgb.g;
    const db = target.b - entry.rgb.b;
    const dist = dr * dr + dg * dg + db * db;
    if (dist < bestDist) {
      bestDist = dist;
      bestCode = entry.code;
    }
  }
  return bestCode;
}

export interface DiscordAnsiExport {
  text: string;
  charCount: number;
  fitsDiscord: boolean;
}

export function gridToDiscordAnsi(grid: AnsiArtGrid): DiscordAnsiExport {
  const ESC = "\x1b";
  const lines = grid.cells.map((row) => {
    let out = "";
    let currentCode: number | null = null;
    for (const cell of row) {
      if (cell.char === " ") {
        out += " ";
        continue;
      }
      const code = cell.fg ? nearestDiscordAnsiCode(cell.fg) : 32;
      if (code !== currentCode) {
        out += `${ESC}[1;${code}m`;
        currentCode = code;
      }
      out += cell.char;
    }
    if (currentCode !== null) out += `${ESC}[0m`;
    return out;
  });

  const text = "```ansi\n" + lines.join("\n") + "\n```";
  return {
    text,
    charCount: text.length,
    fitsDiscord: text.length <= 2000,
  };
}

// ===================================================================
// BASH (echo -e) & PYTHON (print) TRUECOLOR SCRIPT EXPORTERS
// ===================================================================

function buildTruecolorAnsiLines(
  grid: AnsiArtGrid,
  escSeq: string,
): string[] {
  return grid.cells.map((row) => {
    let out = "";
    let lastKey = "";
    let styled = false;

    for (const cell of row) {
      if (cell.char === " " && !cell.bg && !lastKey.includes("|bg:")) {
        out += " ";
        continue;
      }
      const key = `${cell.fg ?? ""}|bg:${cell.bg ?? ""}`;
      if (key !== lastKey) {
        const codes: string[] = [];
        if (cell.fg) {
          const { r, g, b } = hexToRgb(cell.fg);
          codes.push(`38;2;${r};${g};${b}`);
        } else {
          codes.push("39");
        }
        if (cell.bg) {
          const { r, g, b } = hexToRgb(cell.bg);
          codes.push(`48;2;${r};${g};${b}`);
        } else if (lastKey.includes("|bg:#")) {
          codes.push("49");
        }
        out += `${escSeq}[${codes.join(";")}m`;
        lastKey = key;
        styled = true;
      }
      out += cell.char;
    }

    if (styled) {
      out += `${escSeq}[0m`;
    }
    return out;
  });
}

function escapeBashDoubleQuoted(str: string): string {
  // Note: \e escape sequences are inserted as literal `\e`, so escape raw backslashes
  // inside glyphs BEFORE adding ANSI codes. Here we escape per-glyph instead.
  return str
    .replaceAll("\\", "\\\\")
    .replaceAll('"', '\\"')
    .replaceAll("$", "\\$")
    .replaceAll("`", "\\`");
}

function escapePythonString(str: string): string {
  return str.replaceAll("\\", "\\\\").replaceAll('"', '\\"');
}

export function gridToBashScript(grid: AnsiArtGrid): string {
  const lines = grid.cells.map((row) => {
    let out = "";
    let lastKey = "";
    let styled = false;

    for (const cell of row) {
      const safeChar = escapeBashDoubleQuoted(cell.char);
      if (cell.char === " " && !cell.bg && !lastKey.includes("|bg:#")) {
        out += " ";
        continue;
      }
      const key = `${cell.fg ?? ""}|bg:${cell.bg ?? ""}`;
      if (key !== lastKey) {
        const codes: string[] = [];
        if (cell.fg) {
          const { r, g, b } = hexToRgb(cell.fg);
          codes.push(`38;2;${r};${g};${b}`);
        } else {
          codes.push("39");
        }
        if (cell.bg) {
          const { r, g, b } = hexToRgb(cell.bg);
          codes.push(`48;2;${r};${g};${b}`);
        } else if (lastKey.includes("|bg:#")) {
          codes.push("49");
        }
        out += `\\e[${codes.join(";")}m`;
        lastKey = key;
        styled = true;
      }
      out += safeChar;
    }

    if (styled) out += "\\e[0m";
    return `echo -e "${out}"`;
  });

  return ["#!/usr/bin/env bash", "# Generated with ASCIIFIER", ...lines].join(
    "\n",
  );
}

export function gridToPythonScript(grid: AnsiArtGrid): string {
  const lines = grid.cells.map((row) => {
    let out = "";
    let lastKey = "";
    let styled = false;

    for (const cell of row) {
      const safeChar = escapePythonString(cell.char);
      if (cell.char === " " && !cell.bg && !lastKey.includes("|bg:#")) {
        out += " ";
        continue;
      }
      const key = `${cell.fg ?? ""}|bg:${cell.bg ?? ""}`;
      if (key !== lastKey) {
        const codes: string[] = [];
        if (cell.fg) {
          const { r, g, b } = hexToRgb(cell.fg);
          codes.push(`38;2;${r};${g};${b}`);
        } else {
          codes.push("39");
        }
        if (cell.bg) {
          const { r, g, b } = hexToRgb(cell.bg);
          codes.push(`48;2;${r};${g};${b}`);
        } else if (lastKey.includes("|bg:#")) {
          codes.push("49");
        }
        out += `\\x1b[${codes.join(";")}m`;
        lastKey = key;
        styled = true;
      }
      out += safeChar;
    }

    if (styled) out += "\\x1b[0m";
    return `print("${out}")`;
  });

  return ["#!/usr/bin/env python3", "# Generated with ASCIIFIER", ...lines]
    .join(
      "\n",
    );
}

// Keep buildTruecolorAnsiLines exported for terminal previews or tests
export function gridToRawAnsi(grid: AnsiArtGrid): string {
  return buildTruecolorAnsiLines(grid, "\x1b").join("\n");
}
