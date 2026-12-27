// GET /api/v1/art — Public zero-key curated ASCII Museum API
// Example: curl "https://asciifier.app/api/v1/art?cat=animals&fx=vapor&format=ansi"

import { type FreshContext } from "$fresh/server.ts";
import {
  applyBorderToGrid,
  colorizeTextToGrid,
} from "../../../utils/ansi-engine.ts";
import {
  type AsciiArt,
  asciiCollection,
  searchAsciiCollection,
} from "../../../utils/ascii-collection.ts";
import { ASCII_MUSEUM_CATEGORIES } from "../../../utils/constants.ts";
import {
  checkApiV1RateLimit,
  errorResponse,
  formatGridResponse,
  optionsResponse,
  resolveBorder,
  resolveFormat,
  resolvePalette,
} from "../../../utils/api-v1.ts";

function cleanArtLines(art: string): string {
  const lines = art.split("\n").map((l) => l.trimEnd());
  while (lines.length > 0 && lines[0].trim() === "") lines.shift();
  while (lines.length > 0 && lines[lines.length - 1].trim() === "") lines.pop();
  return lines.join("\n");
}

export const handler = (
  req: Request,
  ctx?: FreshContext,
): Response => {
  if (req.method === "OPTIONS") return optionsResponse();

  const url = new URL(req.url);
  const format = resolveFormat(url, req);

  if (req.method !== "GET" && req.method !== "HEAD") {
    return errorResponse("Method not allowed (use GET)", 405, format);
  }

  const rate = checkApiV1RateLimit(req, ctx);
  if (rate.limited) return rate.limited;

  const requestedId = (url.searchParams.get("id") || "").trim();
  const requestedCat = (
    url.searchParams.get("cat") ??
      url.searchParams.get("category") ??
      "all"
  ).trim().toLowerCase();
  const query = (url.searchParams.get("q") || "").trim().slice(0, 40);

  let picked: AsciiArt | undefined;
  let isDeterministic = false;

  if (requestedId) {
    picked = asciiCollection.find((item) => item.id === requestedId);
    if (!picked) {
      return errorResponse(
        `Unknown art id "${requestedId}"`,
        404,
        format,
        rate.headers,
      );
    }
    isDeterministic = true;
  } else {
    const catExists = requestedCat === "all" ||
      ASCII_MUSEUM_CATEGORIES.some((c) => c.value === requestedCat);
    const matches = searchAsciiCollection(
      catExists ? requestedCat : "all",
      query,
    );
    if (matches.length === 0) {
      return errorResponse(
        "No museum pieces matched that category/query.",
        404,
        format,
        rate.headers,
      );
    }
    picked = matches[Math.floor(Math.random() * matches.length)];
  }

  const palette = resolvePalette(
    url.searchParams.get("palette") ?? url.searchParams.get("fx"),
    "asciifier",
  );
  const border = resolveBorder(url.searchParams.get("border"));
  const transparentBg =
    (url.searchParams.get("bg") || "").toLowerCase() === "transparent";

  let grid = colorizeTextToGrid(cleanArtLines(picked.art), palette);
  if (border !== "none") {
    grid = applyBorderToGrid(grid, border, palette);
  }

  const resp = formatGridResponse(
    grid,
    format,
    {
      id: picked.id,
      title: picked.title,
      artist: picked.artist ?? null,
      category: picked.category,
      source: picked.sourceUrl ?? null,
      palette,
      border,
    },
    {
      cacheControl: isDeterministic
        ? "public, max-age=86400, stale-while-revalidate=604800"
        : "no-store",
      title: `${picked.title} — ASCIIFIER Museum`,
      transparentBg,
      rateHeaders: rate.headers,
    },
  );

  if (req.method === "HEAD") {
    return new Response(null, { status: resp.status, headers: resp.headers });
  }
  return resp;
};
