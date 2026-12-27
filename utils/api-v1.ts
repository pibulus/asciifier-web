// ===================================================================
// PUBLIC API v1 UTILITIES - Zero-Key curl & README SVG Engine
// ===================================================================
// Powers GET /api/v1/text, /api/v1/art, and /api/v1/fonts using the
// exact same 42 curated fonts, 11 ANSI palettes, and curated museum
// archive as the browser studio. Edge-cacheable & rate-limited.

import { type FreshContext } from "$fresh/server.ts";
import {
  ANSI_PALETTES,
  type AnsiArtGrid,
  BORDER_OPTIONS,
  type BorderStyleId,
  gridToDiscordAnsi,
  gridToHtml,
  gridToRawAnsi,
  type PaletteId,
} from "./ansi-engine.ts";
import {
  CURATED_FONTS,
  type CuratedFont,
  isFontLoaded,
  registerFlfFontData,
} from "./figlet-engine.ts";
import { escapeHtml } from "./html.ts";

export type ApiFormat = "plain" | "ansi" | "json" | "svg" | "html" | "discord";

export const API_V1_MAX_TEXT = 32;
export const API_V1_RATE_LIMIT = 60;
const RATE_WINDOW_MS = 60_000;
const MAX_RATE_BUCKETS = 5_000;

const rateBuckets = new Map<string, { start: number; count: number }>();

export const API_V1_CORS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, HEAD, OPTIONS",
  "Access-Control-Allow-Headers": "Accept, Content-Type",
  "Cross-Origin-Resource-Policy": "cross-origin",
  "X-Robots-Tag": "noindex, nofollow",
};

const PALETTE_ALIASES: Record<string, PaletteId> = {
  orig: "original",
  original: "original",
  asciifier: "asciifier",
  rainbow: "asciifier",
  neon: "softstack-neon",
  "softstack-neon": "softstack-neon",
  softstack: "softstack-neon",
  sunset: "sunset",
  cyber: "cyber",
  cyberpunk: "cyber",
  toxic: "toxic",
  matrix: "toxic",
  vapor: "vapor",
  vaporwave: "vapor",
  chrome: "chrome",
  fire: "fire",
  amber: "amber",
  gold: "amber",
  mono: "mono",
  phosphor: "mono",
  green: "mono",
};

const VALID_BORDERS = new Set<string>(BORDER_OPTIONS.map((b) => b.value));
const NORMALIZED_FONT_LOOKUP = new Map<string, CuratedFont>();
for (const f of CURATED_FONTS) {
  const keys = [
    f.id,
    f.name,
    f.flfSlug ?? "",
    f.id.replace(/[^a-z0-9]/gi, ""),
    f.name.replace(/[^a-z0-9]/gi, ""),
  ];
  for (const k of keys) {
    const clean = k.trim().toLowerCase();
    if (clean && !NORMALIZED_FONT_LOOKUP.has(clean)) {
      NORMALIZED_FONT_LOOKUP.set(clean, f);
    }
  }
}

export function resolveFont(raw: string | null): CuratedFont {
  if (!raw) {
    return NORMALIZED_FONT_LOOKUP.get("doom") ?? CURATED_FONTS[0];
  }
  const clean = raw.trim().toLowerCase();
  const compact = clean.replace(/[^a-z0-9]/g, "");
  return (
    NORMALIZED_FONT_LOOKUP.get(clean) ??
      NORMALIZED_FONT_LOOKUP.get(compact) ??
      NORMALIZED_FONT_LOOKUP.get("doom") ??
      CURATED_FONTS[0]
  );
}

export function resolvePalette(
  raw: string | null,
  fallback: PaletteId = "asciifier",
): PaletteId {
  if (!raw) return fallback;
  const key = raw.trim().toLowerCase();
  return PALETTE_ALIASES[key] ?? fallback;
}

export function resolveBorder(raw: string | null): BorderStyleId {
  if (!raw) return "none";
  const key = raw.trim().toLowerCase();
  return VALID_BORDERS.has(key) ? (key as BorderStyleId) : "none";
}

export function resolveFormat(url: URL, req: Request): ApiFormat {
  const explicit = (url.searchParams.get("format") || url.searchParams.get("f"))
    ?.trim().toLowerCase();
  if (explicit) {
    switch (explicit) {
      case "plain":
      case "txt":
      case "text":
        return "plain";
      case "ansi":
      case "raw":
      case "color":
      case "term":
        return "ansi";
      case "json":
        return "json";
      case "svg":
        return "svg";
      case "html":
        return "html";
      case "discord":
      case "md":
        return "discord";
      default:
        return "plain";
    }
  }

  const accept = (req.headers.get("accept") || "").toLowerCase();
  if (accept.includes("image/svg+xml")) return "svg";
  if (accept.includes("application/json")) return "json";
  return "plain";
}

export function sanitizeTextParam(raw: string): string {
  // Strip control characters except spaces, normalize whitespace
  return raw
    // deno-lint-ignore no-control-regex
    .replace(/[\x00-\x1F\x7F]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export async function ensureServerFontLoaded(
  font: CuratedFont,
): Promise<boolean> {
  if (font.kind === "ansi" || isFontLoaded(font.id)) return true;
  const slug = font.flfSlug ?? font.id;
  try {
    const fileUrl = new URL(
      `../static/fonts/figlet/${slug}.flf`,
      import.meta.url,
    );
    const flfData = await Deno.readTextFile(fileUrl);
    if (!/^(?:flf2|tlf2)/.test(flfData)) return false;
    registerFlfFontData(font.id, flfData);
    return true;
  } catch {
    return false;
  }
}

export function getClientIp(req: Request, ctx?: FreshContext): string {
  const cfIp = req.headers.get("cf-connecting-ip")?.trim();
  if (cfIp) return cfIp;
  const xff = req.headers.get("x-forwarded-for") || "";
  const last = xff.split(",").pop()?.trim();
  if (last) return last;
  const addr = ctx?.remoteAddr as { hostname?: string } | undefined;
  return addr?.hostname || "local";
}

export interface RateCheckResult {
  limited: Response | null;
  headers: Record<string, string>;
}

export function checkApiV1RateLimit(
  req: Request,
  ctx?: FreshContext,
  limit = API_V1_RATE_LIMIT,
): RateCheckResult {
  const now = Date.now();
  const key = getClientIp(req, ctx);
  let entry = rateBuckets.get(key);
  if (!entry || now - entry.start > RATE_WINDOW_MS) {
    entry = { start: now, count: 0 };
  }
  entry.count += 1;
  rateBuckets.set(key, entry);

  if (rateBuckets.size > MAX_RATE_BUCKETS) {
    for (const [k, v] of rateBuckets) {
      if (now - v.start > RATE_WINDOW_MS) rateBuckets.delete(k);
    }
  }

  const remaining = Math.max(0, limit - entry.count);
  const headers: Record<string, string> = {
    "X-RateLimit-Limit": String(limit),
    "X-RateLimit-Remaining": String(remaining),
  };

  if (entry.count > limit) {
    const retryAfter = Math.max(
      1,
      Math.ceil((RATE_WINDOW_MS - (now - entry.start)) / 1000),
    );
    return {
      headers,
      limited: new Response(
        JSON.stringify({
          error: "Rate limit exceeded (60 req/min). Try again shortly.",
          retryAfter,
        }),
        {
          status: 429,
          headers: {
            "Content-Type": "application/json; charset=utf-8",
            "Cache-Control": "no-store",
            "Retry-After": String(retryAfter),
            ...API_V1_CORS,
            ...headers,
          },
        },
      ),
    };
  }

  return { limited: null, headers };
}

export function resetApiV1RateLimitForTests(): void {
  rateBuckets.clear();
}

export function optionsResponse(): Response {
  return new Response(null, {
    status: 204,
    headers: {
      ...API_V1_CORS,
      "Access-Control-Max-Age": "86400",
    },
  });
}

export function errorResponse(
  message: string,
  status: number,
  format: ApiFormat,
  extraHeaders: Record<string, string> = {},
): Response {
  if (format === "json") {
    return new Response(JSON.stringify({ error: message }), {
      status,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "no-store",
        ...API_V1_CORS,
        ...extraHeaders,
      },
    });
  }
  return new Response(`error: ${message}\n`, {
    status,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-store",
      ...API_V1_CORS,
      ...extraHeaders,
    },
  });
}

function stripXmlUnsafe(str: string): string {
  // deno-lint-ignore no-control-regex
  return str.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, "");
}

function safeHexColor(color: string | undefined, fallback: string): string {
  if (color && /^#[0-9a-fA-F]{3,8}$/.test(color)) return color;
  return fallback;
}

export interface SvgRenderOptions {
  title?: string;
  transparent?: boolean;
  defaultInk?: string;
}

/**
 * Renders any AnsiArtGrid into a crisp, zero-JS, GitHub-README-ready SVG card.
 * Uses xml:space="preserve" and adjacent-color <tspan> runs for tiny payloads.
 */
export function gridToSvg(
  grid: AnsiArtGrid,
  opts: SvgRenderOptions = {},
): string {
  const fontSize = 14;
  const charW = 8.45;
  const lineH = 17.5;
  const padX = 20;
  const padY = 18;
  const cols = Math.max(1, grid.width);
  const rows = Math.max(1, grid.height);

  const svgW = Math.ceil(cols * charW + padX * 2);
  const svgH = Math.ceil(rows * lineH + padY * 2);
  const defaultInk = safeHexColor(opts.defaultInk, "#2BFF88");
  const titleText = escapeHtml(
    stripXmlUnsafe(opts.title || "ASCIIFIER Art").slice(0, 80),
  );

  const rowElements = grid.cells.map((row, rIdx) => {
    const y = (padY + fontSize + rIdx * lineH).toFixed(1);
    // Group adjacent cells with identical fg into minimal <tspan> runs.
    // Blank spaces inherit the previous run's fill to avoid breaking spans.
    const runs: { fg: string; text: string }[] = [];
    for (const cell of row) {
      const ch = stripXmlUnsafe(cell.char || " ");
      const prev = runs[runs.length - 1];
      if (ch === " " && !cell.fg && prev) {
        prev.text += " ";
        continue;
      }
      const fg = safeHexColor(cell.fg, defaultInk);
      if (prev && prev.fg === fg) {
        prev.text += ch;
      } else {
        runs.push({ fg, text: ch });
      }
    }
    // Trim trailing whitespace on the last run to save bytes
    while (runs.length > 0) {
      const last = runs[runs.length - 1];
      const trimmed = last.text.trimEnd();
      if (trimmed.length === 0) {
        runs.pop();
      } else {
        last.text = trimmed;
        break;
      }
    }
    if (runs.length === 0) return "";
    const tspans = runs
      .map((run) => `<tspan fill="${run.fg}">${escapeHtml(run.text)}</tspan>`)
      .join("");
    return `  <text x="${padX}" y="${y}" xml:space="preserve">${tspans}</text>`;
  }).filter(Boolean).join("\n");

  const bgRect = opts.transparent
    ? ""
    : `  <rect x="1" y="1" width="${svgW - 2}" height="${
      svgH - 2
    }" rx="12" fill="#0A0B0F" stroke="#2D2640" stroke-width="2"/>\n`;

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${svgW}" height="${svgH}" viewBox="0 0 ${svgW} ${svgH}" role="img" aria-label="${titleText}">`,
    `  <title>${titleText}</title>`,
    `  <style>text{font-family:ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,"Liberation Mono",monospace;font-size:${fontSize}px;font-weight:700;white-space:pre;}</style>`,
    bgRect.trimEnd(),
    rowElements,
    `</svg>`,
  ].filter(Boolean).join("\n");
}

export function formatGridResponse(
  grid: AnsiArtGrid,
  format: ApiFormat,
  meta: Record<string, unknown>,
  opts: {
    cacheControl: string;
    title?: string;
    transparentBg?: boolean;
    rateHeaders: Record<string, string>;
  },
): Response {
  const baseHeaders: Record<string, string> = {
    ...API_V1_CORS,
    ...opts.rateHeaders,
    "Cache-Control": opts.cacheControl,
    "Vary": "Accept",
  };

  switch (format) {
    case "plain":
      return new Response(`${grid.plain}\n`, {
        status: 200,
        headers: {
          ...baseHeaders,
          "Content-Type": "text/plain; charset=utf-8",
        },
      });

    case "ansi":
      return new Response(`${gridToRawAnsi(grid)}\n`, {
        status: 200,
        headers: {
          ...baseHeaders,
          "Content-Type": "text/plain; charset=utf-8",
        },
      });

    case "discord": {
      const { text } = gridToDiscordAnsi(grid);
      return new Response(`${text}\n`, {
        status: 200,
        headers: {
          ...baseHeaders,
          "Content-Type": "text/plain; charset=utf-8",
        },
      });
    }

    case "html": {
      const html =
        `<pre style="margin:0;padding:16px;background:#0A0B0F;color:#2BFF88;font:700 14px/1.18 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;overflow:auto;">${
          gridToHtml(grid)
        }</pre>`;
      return new Response(html, {
        status: 200,
        headers: {
          ...baseHeaders,
          "Content-Type": "text/html; charset=utf-8",
          "Content-Security-Policy":
            "default-src 'none'; style-src 'unsafe-inline'",
        },
      });
    }

    case "svg": {
      const svg = gridToSvg(grid, {
        title: opts.title,
        transparent: opts.transparentBg,
      });
      return new Response(svg, {
        status: 200,
        headers: {
          ...baseHeaders,
          "Content-Type": "image/svg+xml; charset=utf-8",
          "Content-Security-Policy":
            "default-src 'none'; style-src 'unsafe-inline'",
        },
      });
    }

    case "json":
      return new Response(
        JSON.stringify({
          ...meta,
          width: grid.width,
          height: grid.height,
          art: grid.plain,
          ansi: gridToRawAnsi(grid),
        }),
        {
          status: 200,
          headers: {
            ...baseHeaders,
            "Content-Type": "application/json; charset=utf-8",
          },
        },
      );
  }
}

export function listPublicCatalogMeta() {
  return {
    fonts: CURATED_FONTS.map((f) => ({
      id: f.id,
      name: f.name,
      kind: f.kind,
      category: f.category,
    })),
    palettes: ANSI_PALETTES.map((p) => ({
      id: p.id,
      name: p.name,
      stops: p.stops,
    })),
    borders: BORDER_OPTIONS.map((b) => b.value),
    formats: ["plain", "ansi", "json", "svg", "html", "discord"],
  };
}
