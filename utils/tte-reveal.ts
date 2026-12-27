// ===================================================================
// TTE REVEAL ENGINE - Pure Client-Side Canvas 2D TerminalTextEffects
// ===================================================================
// Zero-dependency 60fps CRT reveal animations inspired by
// TerminalTextEffects (TTE). Operates over any AnsiArtGrid or plain
// ASCII string using a temporary Retina <canvas> overlay, then hands
// back cleanly to the selectable DOM <pre> with zero layout shift.

import { type AnsiArtGrid } from "./ansi-engine.ts";

export type ActiveTteEffectId =
  | "decrypt"
  | "rain"
  | "beams"
  | "pour"
  | "expand"
  | "wave";

export type TteEffectId = ActiveTteEffectId | "random" | "off";

export interface TteEffectMeta {
  id: TteEffectId;
  label: string;
  shortName: string;
  hint: string;
}

export const ACTIVE_TTE_EFFECTS: ActiveTteEffectId[] = [
  "decrypt",
  "rain",
  "beams",
  "pour",
  "expand",
  "wave",
];

export const TTE_EFFECTS: TteEffectMeta[] = [
  {
    id: "decrypt",
    label: "Decrypt",
    shortName: "decrypt",
    hint: "Cipher scramble locking into glyphs",
  },
  {
    id: "rain",
    label: "Rain",
    shortName: "rain",
    hint: "Phosphor glyphs dropping into rows",
  },
  {
    id: "beams",
    label: "Beams",
    shortName: "beams",
    hint: "Crossed CRT laser scanlines lighting art",
  },
  {
    id: "pour",
    label: "Pour",
    shortName: "pour",
    hint: "Turbo BBS baud sweep row by row",
  },
  {
    id: "expand",
    label: "Expand",
    shortName: "expand",
    hint: "Shockwave bloom from center outward",
  },
  {
    id: "wave",
    label: "Wave",
    shortName: "wave",
    hint: "Diagonal chromatic sine crest",
  },
  {
    id: "random",
    label: "Random",
    shortName: "rand",
    hint: "Roll a fresh reveal every load",
  },
  {
    id: "off",
    label: "Instant",
    shortName: "off",
    hint: "No reveal animation (instant render)",
  },
];

const TTE_STORAGE_KEY = "asciifier_tte_v1";
const VALID_TTE_IDS = new Set<string>(TTE_EFFECTS.map((e) => e.id));

const CIPHER_GLYPHS = "░▒▓█@#$%&*+=-:/\\<>?!01";
const BLOOM_GLYPHS = "·:░▒▓";

export function loadSavedTteEffect(): TteEffectId {
  if (typeof localStorage === "undefined") return "decrypt";
  try {
    const saved = localStorage.getItem(TTE_STORAGE_KEY);
    if (saved && VALID_TTE_IDS.has(saved)) return saved as TteEffectId;
  } catch {
    // Ignore storage access errors
  }
  return "decrypt";
}

export function saveTteEffect(effect: TteEffectId): void {
  if (typeof localStorage === "undefined") return;
  try {
    localStorage.setItem(TTE_STORAGE_KEY, effect);
  } catch {
    // Ignore storage access errors
  }
}

export function resolveTteEffect(
  effect: TteEffectId,
  seed?: number,
): ActiveTteEffectId | null {
  if (effect === "off") return null;
  if (effect === "random") {
    const idx = typeof seed === "number"
      ? Math.abs(Math.trunc(seed)) % ACTIVE_TTE_EFFECTS.length
      : Math.floor(Math.random() * ACTIVE_TTE_EFFECTS.length);
    return ACTIVE_TTE_EFFECTS[idx];
  }
  return effect;
}

export interface IndexedCell {
  r: number;
  c: number;
  char: string;
  fg: string;
  bg?: string;
  /** Deterministic pseudo-random unit value in [0, 1) */
  rand: number;
}

export interface IndexedArt {
  cells: IndexedCell[];
  cols: number;
  rows: number;
}

function hashUnit(r: number, c: number, code: number): number {
  let h = (r * 374761393 + c * 668265263 + code * 2147483647) >>> 0;
  h = ((h ^ (h >>> 13)) * 1274126177) >>> 0;
  h = (h ^ (h >>> 16)) >>> 0;
  return (h % 10_000) / 10_000;
}

export function indexArtForTte(
  grid: AnsiArtGrid | null | undefined,
  plain: string,
  fallbackColor: string,
): IndexedArt {
  const cells: IndexedCell[] = [];
  if (grid && grid.cells.length > 0) {
    const rows = grid.height || grid.cells.length;
    const cols = grid.width ||
      Math.max(1, ...grid.cells.map((row) => row.length));
    for (let r = 0; r < grid.cells.length; r++) {
      const row = grid.cells[r];
      for (let c = 0; c < row.length; c++) {
        const cell = row[c];
        const ch = cell.char || " ";
        if (ch === " " && !cell.bg) continue;
        cells.push({
          r,
          c,
          char: ch,
          fg: cell.fg || fallbackColor,
          bg: cell.bg,
          rand: hashUnit(r, c, ch.charCodeAt(0)),
        });
      }
    }
    return { cells, cols: Math.max(1, cols), rows: Math.max(1, rows) };
  }

  const lines = plain.split("\n");
  const rows = Math.max(1, lines.length);
  let cols = 1;
  for (let r = 0; r < lines.length; r++) {
    const chars = Array.from(lines[r]);
    if (chars.length > cols) cols = chars.length;
    for (let c = 0; c < chars.length; c++) {
      const ch = chars[c];
      if (ch === " " || ch === "\r" || ch === "\t") continue;
      cells.push({
        r,
        c,
        char: ch,
        fg: fallbackColor,
        rand: hashUnit(r, c, ch.charCodeAt(0)),
      });
    }
  }
  return { cells, cols, rows };
}

export interface CellFrame {
  visible: boolean;
  char: string;
  color: string;
  alpha: number;
  offsetX: number;
  offsetY: number;
  flare: boolean;
}

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

/**
 * Pure deterministic per-cell state at normalized progress p in [0, 1].
 * Exported directly so every effect is unit-testable without a browser DOM.
 */
export function computeTteCellFrame(
  effect: ActiveTteEffectId,
  cell: IndexedCell,
  progress: number,
  cols: number,
  rows: number,
  accentColor: string,
  cellH: number,
): CellFrame {
  const p = clamp01(progress);
  const nx = cols > 1 ? cell.c / (cols - 1) : 0.5;
  const ny = rows > 1 ? cell.r / (rows - 1) : 0.5;

  // Guarantee exact settled final state at p >= 1
  if (p >= 1) {
    return {
      visible: true,
      char: cell.char,
      color: cell.fg,
      alpha: 1,
      offsetX: 0,
      offsetY: 0,
      flare: false,
    };
  }

  switch (effect) {
    case "decrypt": {
      const appearAt = cell.rand * 0.16;
      if (p < appearAt) {
        return {
          visible: false,
          char: cell.char,
          color: cell.fg,
          alpha: 0,
          offsetX: 0,
          offsetY: 0,
          flare: false,
        };
      }
      const lockAt = 0.22 + nx * 0.34 + cell.rand * 0.38;
      if (p >= lockAt) {
        const flare = p - lockAt < 0.085;
        return {
          visible: true,
          char: cell.char,
          color: flare ? "#FFFDF7" : cell.fg,
          alpha: 1,
          offsetX: 0,
          offsetY: 0,
          flare,
        };
      }
      const tick = Math.floor(p * 34 + cell.rand * 97);
      const scrambleChar = CIPHER_GLYPHS[tick % CIPHER_GLYPHS.length];
      return {
        visible: true,
        char: scrambleChar,
        color: accentColor,
        alpha: 0.72,
        offsetX: 0,
        offsetY: 0,
        flare: false,
      };
    }

    case "rain": {
      const colSeed = hashUnit(0, cell.c, 17);
      const start = colSeed * 0.36 + (1 - ny) * 0.14;
      const span = 0.48;
      const local = clamp01((p - start) / span);
      if (local <= 0) {
        return {
          visible: false,
          char: cell.char,
          color: cell.fg,
          alpha: 0,
          offsetX: 0,
          offsetY: 0,
          flare: false,
        };
      }
      const eased = 1 - Math.pow(1 - local, 3);
      const dropDistance = Math.max(cellH * 4, (cell.r + 3) * cellH * 0.65);
      const offsetY = -(1 - eased) * dropDistance;
      const falling = local < 0.92;
      const trailChar = falling
        ? CIPHER_GLYPHS[
          Math.floor(p * 26 + cell.c * 3 + cell.r) % CIPHER_GLYPHS.length
        ]
        : cell.char;
      return {
        visible: true,
        char: trailChar,
        color: falling ? accentColor : cell.fg,
        alpha: 0.35 + 0.65 * eased,
        offsetX: 0,
        offsetY,
        flare: local > 0.88 && local < 0.99,
      };
    }

    case "beams": {
      const hBeam = p * 1.18 - 0.06;
      const vBeam = p * 1.18 - 0.14;
      const hitH = ny <= hBeam;
      const hitV = nx <= vBeam;
      if (!hitH && !hitV) {
        return {
          visible: false,
          char: cell.char,
          color: cell.fg,
          alpha: 0,
          offsetX: 0,
          offsetY: 0,
          flare: false,
        };
      }
      const distH = Math.abs(ny - hBeam);
      const distV = Math.abs(nx - vBeam);
      const nearFront = distH < 0.075 || distV < 0.065;
      const bothHit = hitH && hitV;
      return {
        visible: true,
        char: cell.char,
        color: nearFront ? "#FFFDF7" : (bothHit ? cell.fg : accentColor),
        alpha: bothHit ? 1 : 0.72,
        offsetX: 0,
        offsetY: 0,
        flare: nearFront,
      };
    }

    case "pour": {
      const rowStart = ny * 0.72;
      const colNorm = cell.r % 2 === 0 ? nx : 1 - nx;
      const revealAt = rowStart + colNorm * 0.22;
      if (p < revealAt) {
        return {
          visible: false,
          char: cell.char,
          color: cell.fg,
          alpha: 0,
          offsetX: 0,
          offsetY: 0,
          flare: false,
        };
      }
      const age = p - revealAt;
      const flare = age < 0.075;
      const slide = age < 0.09 ? (1 - age / 0.09) * -cellH * 0.55 : 0;
      return {
        visible: true,
        char: cell.char,
        color: flare ? "#FFFDF7" : cell.fg,
        alpha: 1,
        offsetX: 0,
        offsetY: slide,
        flare,
      };
    }

    case "expand": {
      const dx = (nx - 0.5) * 1.15;
      const dy = (ny - 0.5) * 1.15;
      const dist = Math.hypot(dx, dy); // ~0..0.82
      const front = p * 1.05;
      if (dist > front) {
        return {
          visible: false,
          char: cell.char,
          color: cell.fg,
          alpha: 0,
          offsetX: 0,
          offsetY: 0,
          flare: false,
        };
      }
      const depth = front - dist;
      const onRim = depth < 0.14;
      const rimChar = onRim
        ? BLOOM_GLYPHS[
          Math.min(
            BLOOM_GLYPHS.length - 1,
            Math.floor((depth / 0.14) * BLOOM_GLYPHS.length),
          )
        ]
        : cell.char;
      return {
        visible: true,
        char: rimChar,
        color: onRim ? accentColor : cell.fg,
        alpha: clamp01(depth / 0.11),
        offsetX: 0,
        offsetY: 0,
        flare: depth < 0.06,
      };
    }

    case "wave": {
      const diag = nx * 0.65 + ny * 0.35;
      const revealAt = diag * 0.52;
      if (p < revealAt) {
        return {
          visible: false,
          char: cell.char,
          color: cell.fg,
          alpha: 0,
          offsetX: 0,
          offsetY: 0,
          flare: false,
        };
      }
      const local = clamp01((p - revealAt) / 0.44);
      const crest = Math.sin(local * Math.PI);
      const lift = -crest * Math.max(4, cellH * 0.72);
      const flare = crest > 0.72;
      return {
        visible: true,
        char: cell.char,
        color: flare ? accentColor : cell.fg,
        alpha: clamp01(local * 2.2),
        offsetX: 0,
        offsetY: lift,
        flare,
      };
    }
  }
}

export interface RunTteOptions {
  effect: ActiveTteEffectId;
  width: number;
  height: number;
  fontSizePx: number;
  fontFamily: string;
  accentColor: string;
  fallbackColor: string;
  durationMs?: number;
  onDone: () => void;
}

export interface TteHandle {
  cancel: () => void;
}

export function runTteReveal(
  canvas: HTMLCanvasElement,
  grid: AnsiArtGrid | null | undefined,
  plain: string,
  opts: RunTteOptions,
): TteHandle {
  const indexed = indexArtForTte(grid, plain, opts.fallbackColor);
  if (indexed.cells.length === 0 || opts.width <= 0 || opts.height <= 0) {
    opts.onDone();
    return { cancel: () => {} };
  }

  const ctx = canvas.getContext("2d");
  if (!ctx) {
    opts.onDone();
    return { cancel: () => {} };
  }

  const dpr = Math.min(2, globalThis.devicePixelRatio || 1);
  const w = Math.max(1, Math.ceil(opts.width));
  const h = Math.max(1, Math.ceil(opts.height));
  canvas.width = Math.ceil(w * dpr);
  canvas.height = Math.ceil(h * dpr);

  const cellW = w / indexed.cols;
  const cellH = h / indexed.rows;
  const drawFontPx = Math.max(4, opts.fontSizePx);
  const duration = opts.durationMs ??
    (indexed.cells.length > 2500 ? 640 : 760);

  let rafId = 0;
  let cancelled = false;
  const startedAt = performance.now();

  const renderFrame = (now: number) => {
    if (cancelled) return;
    const progress = clamp01((now - startedAt) / duration);

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.font = `700 ${drawFontPx.toFixed(2)}px ${opts.fontFamily}`;
    ctx.textBaseline = "top";

    // Draw subtle scanline glow bar for beams effect
    if (opts.effect === "beams" && progress < 0.96) {
      const hy = (progress * 1.18 - 0.06) * h;
      const vx = (progress * 1.18 - 0.14) * w;
      ctx.save();
      ctx.globalAlpha = 0.22;
      ctx.fillStyle = opts.accentColor;
      if (hy >= 0 && hy <= h) {
        ctx.fillRect(0, hy - 1.5, w, 3);
      }
      if (vx >= 0 && vx <= w) {
        ctx.fillRect(vx - 1.5, 0, 3, h);
      }
      ctx.restore();
    }

    for (let i = 0; i < indexed.cells.length; i++) {
      const cell = indexed.cells[i];
      const frame = computeTteCellFrame(
        opts.effect,
        cell,
        progress,
        indexed.cols,
        indexed.rows,
        opts.accentColor,
        cellH,
      );
      if (!frame.visible) continue;

      const x = cell.c * cellW + frame.offsetX;
      const y = cell.r * cellH + frame.offsetY;

      if (cell.bg && progress > 0.3) {
        ctx.globalAlpha = frame.alpha * 0.85;
        ctx.fillStyle = cell.bg;
        ctx.fillRect(x, y, Math.ceil(cellW), Math.ceil(cellH));
      }

      ctx.globalAlpha = frame.alpha;
      ctx.fillStyle = frame.color;
      if (frame.flare && indexed.cells.length <= 2200) {
        ctx.shadowColor = opts.accentColor;
        ctx.shadowBlur = 7;
        ctx.fillText(frame.char, x, y);
        ctx.shadowBlur = 0;
      } else {
        ctx.fillText(frame.char, x, y);
      }
    }

    ctx.globalAlpha = 1;

    if (progress < 1) {
      rafId = requestAnimationFrame(renderFrame);
    } else {
      ctx.clearRect(0, 0, w, h);
      opts.onDone();
    }
  };

  rafId = requestAnimationFrame(renderFrame);

  return {
    cancel: () => {
      if (cancelled) return;
      cancelled = true;
      if (rafId) cancelAnimationFrame(rafId);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    },
  };
}
