// ===================================================================
// CLIENT-SIDE FIGLET + NATIVE ANSI FONT ENGINE
// ===================================================================
// Powered by Pat Gillespie's MIT figlet.js (browser build) +
// 36 verified curated .flf bangers + 6 native full-color BBS ANSI fonts.

import figletBrowser from "./vendor/figlet-browser.js";
import {
  type AnsiArtGrid,
  applyBorderToGrid,
  type BorderStyleId,
  colorizeTextToGrid,
  type NativeAnsiStyleId,
  type PaletteId,
  type ParsedTdfFont,
  renderNativeAnsiFont,
  renderTdfFont,
} from "./ansi-engine.ts";

export type FontCategory = "all" | "ansi" | "3d" | "street" | "retro" | "clean";

export interface CuratedFont {
  id: string;
  name: string;
  kind: "ansi" | "figlet";
  category: Exclude<FontCategory, "all">;
  flfSlug?: string;
  defaultPalette?: PaletteId;
  badge: string;
}

export const FONT_CATEGORIES: { id: FontCategory; label: string }[] = [
  { id: "all", label: "All" },
  { id: "ansi", label: "ANSI Color" },
  { id: "3d", label: "3D & Block" },
  { id: "street", label: "Street & Heavy" },
  { id: "retro", label: "BBS & Retro" },
  { id: "clean", label: "Clean & Crisp" },
];

export const CURATED_FONTS: CuratedFont[] = [
  // ── 6 Native Full-Color TheDraw / BBS ANSI Fonts ──────────────────
  {
    id: "ansi-no-delay",
    name: "No Delay",
    kind: "ansi",
    category: "ansi",
    defaultPalette: "sunset",
    badge: "ANSI",
  },
  {
    id: "ansi-braindmg",
    name: "BrainDmg",
    kind: "ansi",
    category: "ansi",
    defaultPalette: "cyber",
    badge: "ANSI",
  },
  {
    id: "ansi-neon-slab",
    name: "Neon Slab",
    kind: "ansi",
    category: "ansi",
    defaultPalette: "softstack-neon",
    badge: "ANSI",
  },
  {
    id: "ansi-cyber-grid",
    name: "Cyber Grid",
    kind: "ansi",
    category: "ansi",
    defaultPalette: "vapor",
    badge: "ANSI",
  },
  {
    id: "ansi-toxic-melt",
    name: "Toxic Melt",
    kind: "ansi",
    category: "ansi",
    defaultPalette: "toxic",
    badge: "ANSI",
  },
  {
    id: "ansi-chrome-wave",
    name: "Chrome Wave",
    kind: "ansi",
    category: "ansi",
    defaultPalette: "chrome",
    badge: "ANSI",
  },

  // ── 36 Verified Curated FIGlet (.flf) Bangers ─────────────────────
  {
    id: "ansi-shadow",
    name: "ANSI Shadow",
    kind: "figlet",
    category: "ansi",
    flfSlug: "ansi-shadow",
    defaultPalette: "softstack-neon",
    badge: "FIG",
  },
  {
    id: "ansi-regular",
    name: "ANSI Regular",
    kind: "figlet",
    category: "ansi",
    flfSlug: "ansi-regular",
    defaultPalette: "cyber",
    badge: "FIG",
  },
  {
    id: "dos-rebel",
    name: "DOS Rebel",
    kind: "figlet",
    category: "ansi",
    flfSlug: "dos-rebel",
    defaultPalette: "sunset",
    badge: "BBS",
  },
  {
    id: "electronic",
    name: "Electronic",
    kind: "figlet",
    category: "ansi",
    flfSlug: "electronic",
    defaultPalette: "cyber",
    badge: "BBS",
  },
  {
    id: "delta-corps",
    name: "Delta Corps",
    kind: "figlet",
    category: "ansi",
    flfSlug: "delta-corps",
    defaultPalette: "vapor",
    badge: "BBS",
  },
  {
    id: "sub-zero",
    name: "Sub-Zero",
    kind: "figlet",
    category: "ansi",
    flfSlug: "sub-zero",
    defaultPalette: "chrome",
    badge: "BLOCK",
  },
  {
    id: "shaded-blocky",
    name: "Shaded Blocky",
    kind: "figlet",
    category: "ansi",
    flfSlug: "shaded-blocky",
    defaultPalette: "toxic",
    badge: "BLOCK",
  },
  {
    id: "pagga",
    name: "Pagga",
    kind: "figlet",
    category: "ansi",
    flfSlug: "pagga",
    defaultPalette: "softstack-neon",
    badge: "MINI",
  },
  {
    id: "calvin-s",
    name: "Calvin S",
    kind: "figlet",
    category: "clean",
    flfSlug: "calvin-s",
    badge: "MINI",
  },
  {
    id: "3d-ascii",
    name: "3D-ASCII",
    kind: "figlet",
    category: "3d",
    flfSlug: "3d-ascii",
    badge: "3D",
  },
  {
    id: "larry-3d",
    name: "Larry 3D",
    kind: "figlet",
    category: "3d",
    flfSlug: "larry-3d",
    badge: "3D",
  },
  {
    id: "isometric1",
    name: "Isometric",
    kind: "figlet",
    category: "3d",
    flfSlug: "isometric1",
    badge: "3D",
  },
  {
    id: "3-d",
    name: "3-D",
    kind: "figlet",
    category: "3d",
    flfSlug: "3-d",
    badge: "3D",
  },
  {
    id: "modular",
    name: "Modular",
    kind: "figlet",
    category: "3d",
    flfSlug: "modular",
    badge: "BLOCK",
  },
  {
    id: "graffiti",
    name: "Graffiti",
    kind: "figlet",
    category: "street",
    flfSlug: "graffiti",
    badge: "STREET",
  },
  {
    id: "bloody",
    name: "Bloody",
    kind: "figlet",
    category: "street",
    flfSlug: "bloody",
    defaultPalette: "fire",
    badge: "HEAVY",
  },
  {
    id: "doom",
    name: "Doom",
    kind: "figlet",
    category: "retro",
    flfSlug: "doom",
    badge: "CLASSIC",
  },
  {
    id: "poison",
    name: "Poison",
    kind: "figlet",
    category: "street",
    flfSlug: "poison",
    defaultPalette: "toxic",
    badge: "HEAVY",
  },
  {
    id: "fire-font-s",
    name: "Fire Font",
    kind: "figlet",
    category: "street",
    flfSlug: "fire-font-s",
    defaultPalette: "fire",
    badge: "FLAME",
  },
  {
    id: "epic",
    name: "Epic",
    kind: "figlet",
    category: "3d",
    flfSlug: "epic",
    badge: "BIG",
  },
  {
    id: "alligator2",
    name: "Alligator",
    kind: "figlet",
    category: "street",
    flfSlug: "alligator2",
    badge: "WILD",
  },
  {
    id: "chunky",
    name: "Chunky",
    kind: "figlet",
    category: "retro",
    flfSlug: "chunky",
    badge: "BOLD",
  },
  {
    id: "star-wars",
    name: "Star Wars",
    kind: "figlet",
    category: "retro",
    flfSlug: "star-wars",
    badge: "SCI-FI",
  },
  {
    id: "standard",
    name: "Standard",
    kind: "figlet",
    category: "clean",
    flfSlug: "standard",
    badge: "CLASSIC",
  },
  {
    id: "slant",
    name: "Slant",
    kind: "figlet",
    category: "clean",
    flfSlug: "slant",
    badge: "CLEAN",
  },
  {
    id: "big",
    name: "Big",
    kind: "figlet",
    category: "clean",
    flfSlug: "big",
    badge: "CLASSIC",
  },
  {
    id: "small",
    name: "Small",
    kind: "figlet",
    category: "clean",
    flfSlug: "small",
    badge: "MINI",
  },
  {
    id: "ogre",
    name: "Ogre",
    kind: "figlet",
    category: "retro",
    flfSlug: "ogre",
    badge: "RETRO",
  },
  {
    id: "shadow",
    name: "Shadow",
    kind: "figlet",
    category: "3d",
    flfSlug: "shadow",
    badge: "SHADE",
  },
  {
    id: "cyberlarge",
    name: "Cyberlarge",
    kind: "figlet",
    category: "retro",
    flfSlug: "cyberlarge",
    badge: "CYBER",
  },
  {
    id: "speed",
    name: "Speed",
    kind: "figlet",
    category: "street",
    flfSlug: "speed",
    badge: "FAST",
  },
  {
    id: "puffy",
    name: "Puffy",
    kind: "figlet",
    category: "street",
    flfSlug: "puffy",
    badge: "BUBBLE",
  },
  {
    id: "rounded",
    name: "Rounded",
    kind: "figlet",
    category: "clean",
    flfSlug: "rounded",
    badge: "SOFT",
  },
  {
    id: "varsity",
    name: "Varsity",
    kind: "figlet",
    category: "retro",
    flfSlug: "varsity",
    badge: "RETRO",
  },
  {
    id: "colossal",
    name: "Colossal",
    kind: "figlet",
    category: "3d",
    flfSlug: "colossal",
    badge: "BIG",
  },
  {
    id: "nancyj",
    name: "NancyJ",
    kind: "figlet",
    category: "retro",
    flfSlug: "nancyj",
    badge: "BBS",
  },
];

export const CURATED_FONT_MAP: Record<string, CuratedFont> = Object.fromEntries(
  CURATED_FONTS.map((f) => [f.id, f]),
);

const parsedFonts = new Set<string>();
const inflightLoads = new Map<string, Promise<boolean>>();

interface FigletBrowserApi {
  parseFont: (name: string, data: string) => void;
  textSync: (
    text: string,
    options: {
      font: string;
      horizontalLayout?: string;
      verticalLayout?: string;
    },
  ) => string;
}

const figlet = figletBrowser as unknown as FigletBrowserApi;

export function registerFlfFontData(fontId: string, flfData: string): void {
  if (parsedFonts.has(fontId)) return;
  figlet.parseFont(fontId, flfData);
  parsedFonts.add(fontId);
}

export function isFontLoaded(fontId: string): boolean {
  const font = CURATED_FONT_MAP[fontId];
  if (!font) return false;
  if (font.kind === "ansi") return true;
  return parsedFonts.has(fontId);
}

export function ensureFontLoaded(fontId: string): Promise<boolean> {
  const font = CURATED_FONT_MAP[fontId];
  if (!font) return Promise.resolve(false);
  if (font.kind === "ansi" || parsedFonts.has(fontId)) {
    return Promise.resolve(true);
  }

  const existing = inflightLoads.get(fontId);
  if (existing) return existing;

  const slug = font.flfSlug ?? fontId;
  const loader = (async () => {
    try {
      const response = await fetch(`/fonts/figlet/${slug}.flf`);
      if (!response.ok) return false;
      const flfData = await response.text();
      if (!/^(?:flf2|tlf2)/.test(flfData)) return false;
      registerFlfFontData(fontId, flfData);
      return true;
    } catch {
      return false;
    } finally {
      inflightLoads.delete(fontId);
    }
  })();

  inflightLoads.set(fontId, loader);
  return loader;
}

export async function preloadCuratedFonts(
  fontIds: string[],
  onLoaded?: (fontId: string) => void,
  concurrency = 6,
): Promise<void> {
  const queue = fontIds.filter((id) => !isFontLoaded(id));
  if (queue.length === 0) return;

  let index = 0;
  const worker = async () => {
    while (index < queue.length) {
      const nextId = queue[index++];
      const ok = await ensureFontLoaded(nextId);
      if (ok && onLoaded) onLoaded(nextId);
    }
  };

  await Promise.all(
    Array.from({ length: Math.min(concurrency, queue.length) }, () => worker()),
  );
}

export interface RenderOptions {
  palette?: PaletteId;
  border?: BorderStyleId;
  customTdf?: ParsedTdfFont | null;
  /** Optional max character width: multi-word phrases stack cleanly onto centered lines */
  maxCols?: number;
}

function stackGridsCentered(grids: AnsiArtGrid[]): AnsiArtGrid {
  const maxWidth = grids.reduce((m, g) => Math.max(m, g.width), 0);
  const cells: AnsiArtGrid["cells"] = [];
  let hasNativeColor = false;

  grids.forEach((g, idx) => {
    if (g.hasNativeColor) hasNativeColor = true;
    const padLeft = Math.floor((maxWidth - g.width) / 2);
    for (const row of g.cells) {
      const padded = [
        ...Array.from({ length: padLeft }, () => ({ char: " " })),
        ...row,
      ];
      while (padded.length < maxWidth) padded.push({ char: " " });
      cells.push(padded);
    }
    if (idx < grids.length - 1) {
      cells.push(Array.from({ length: maxWidth }, () => ({ char: " " })));
    }
  });

  const plain = cells.map((r) => r.map((c) => c.char).join("").trimEnd()).join(
    "\n",
  );
  return {
    cells,
    plain,
    width: maxWidth,
    height: cells.length,
    hasNativeColor,
  };
}

function renderSingleLineUnbordered(
  fontId: string,
  text: string,
  palette: PaletteId,
  customTdf?: ParsedTdfFont | null,
): AnsiArtGrid | null {
  if (fontId === "custom-tdf" && customTdf) {
    return renderTdfFont(customTdf, text, palette);
  }

  const font = CURATED_FONT_MAP[fontId];
  if (!font) return null;

  if (font.kind === "ansi") {
    return renderNativeAnsiFont(
      font.id as NativeAnsiStyleId,
      text,
      palette,
    );
  }

  if (!parsedFonts.has(fontId)) {
    return null;
  }

  const ascii = figlet.textSync(text, {
    font: fontId,
    horizontalLayout: "fitted",
    verticalLayout: "fitted",
  });

  const effectivePalette = palette === "original" && font.defaultPalette
    ? font.defaultPalette
    : palette;

  return colorizeTextToGrid(ascii, effectivePalette, "none");
}

export function renderFontSync(
  fontId: string,
  rawText: string,
  options: RenderOptions = {},
): AnsiArtGrid | null {
  const text = (rawText || "").slice(0, 32);
  if (!text.trim()) {
    return { cells: [], plain: "", width: 0, height: 0, hasNativeColor: false };
  }

  const palette = options.palette ?? "original";
  const border = options.border ?? "none";
  const font = CURATED_FONT_MAP[fontId];
  const borderPalette = font?.kind === "ansi" && palette === "original"
    ? (font.defaultPalette ?? "original")
    : palette;

  const single = renderSingleLineUnbordered(
    fontId,
    text,
    palette,
    options.customTdf,
  );
  if (!single) return null;

  // Smart multi-word stacking when a long phrase exceeds maxCols
  if (
    options.maxCols &&
    single.width > options.maxCols &&
    text.trim().includes(" ")
  ) {
    const words = text.trim().split(/\s+/);
    const lineGrids: AnsiArtGrid[] = [];
    let currentLine = words[0];
    let currentGrid = renderSingleLineUnbordered(
      fontId,
      currentLine,
      palette,
      options.customTdf,
    );

    for (let i = 1; i < words.length; i++) {
      const candidate = `${currentLine} ${words[i]}`;
      const candidateGrid = renderSingleLineUnbordered(
        fontId,
        candidate,
        palette,
        options.customTdf,
      );
      if (candidateGrid && candidateGrid.width <= options.maxCols) {
        currentLine = candidate;
        currentGrid = candidateGrid;
      } else {
        if (currentGrid) lineGrids.push(currentGrid);
        currentLine = words[i];
        currentGrid = renderSingleLineUnbordered(
          fontId,
          currentLine,
          palette,
          options.customTdf,
        );
      }
    }
    if (currentGrid) lineGrids.push(currentGrid);

    if (lineGrids.length > 1) {
      const stacked = stackGridsCentered(lineGrids);
      return applyBorderToGrid(stacked, border, borderPalette);
    }
  }

  return applyBorderToGrid(single, border, borderPalette);
}

export async function renderFontAsync(
  fontId: string,
  rawText: string,
  options: RenderOptions = {},
): Promise<AnsiArtGrid> {
  if (fontId !== "custom-tdf") {
    await ensureFontLoaded(fontId);
  }
  const rendered = renderFontSync(fontId, rawText, options);
  if (rendered) return rendered;
  // Graceful fallback to native ANSI font if a network glitch occurs
  return renderNativeAnsiFont("ansi-no-delay", rawText, options.palette);
}
