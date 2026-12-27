// GET /api/v1/text — Public zero-key FIGlet + ANSI banner API
// Example: curl "https://asciifier.app/api/v1/text?t=HELLO&font=doom&fx=cyber&format=ansi"

import { type FreshContext } from "$fresh/server.ts";
import { renderFontSync } from "../../../utils/figlet-engine.ts";
import {
  API_V1_MAX_TEXT,
  checkApiV1RateLimit,
  ensureServerFontLoaded,
  errorResponse,
  formatGridResponse,
  optionsResponse,
  resolveBorder,
  resolveFont,
  resolveFormat,
  resolvePalette,
  sanitizeTextParam,
} from "../../../utils/api-v1.ts";

export const handler = async (
  req: Request,
  ctx?: FreshContext,
): Promise<Response> => {
  if (req.method === "OPTIONS") return optionsResponse();

  const url = new URL(req.url);
  const format = resolveFormat(url, req);

  if (req.method !== "GET" && req.method !== "HEAD") {
    return errorResponse("Method not allowed (use GET)", 405, format);
  }

  const rate = checkApiV1RateLimit(req, ctx);
  if (rate.limited) return rate.limited;

  const rawText = url.searchParams.get("t") ?? url.searchParams.get("text") ??
    "";
  const text = sanitizeTextParam(rawText);

  if (!text) {
    return errorResponse(
      "Missing required ?t= (or ?text=) parameter. Example: /api/v1/text?t=HELLO",
      400,
      format,
      rate.headers,
    );
  }

  if (text.length > API_V1_MAX_TEXT) {
    return errorResponse(
      `Text must be ${API_V1_MAX_TEXT} characters or fewer (got ${text.length}).`,
      400,
      format,
      rate.headers,
    );
  }

  const font = resolveFont(url.searchParams.get("font"));
  const palette = resolvePalette(
    url.searchParams.get("palette") ?? url.searchParams.get("fx"),
    "asciifier",
  );
  const border = resolveBorder(url.searchParams.get("border"));
  const rawWidth = Number(url.searchParams.get("width") || "0");
  const maxCols = Number.isFinite(rawWidth) && rawWidth >= 24 && rawWidth <= 140
    ? Math.trunc(rawWidth)
    : undefined;
  const transparentBg =
    (url.searchParams.get("bg") || "").toLowerCase() === "transparent";

  const loaded = await ensureServerFontLoaded(font);
  if (!loaded) {
    return errorResponse(
      `Could not load font "${font.id}"`,
      500,
      format,
      rate.headers,
    );
  }

  const grid = renderFontSync(font.id, text, {
    palette,
    border,
    maxCols,
  });

  if (!grid || !grid.plain.trim()) {
    return errorResponse(
      "Could not render banner for given input",
      500,
      format,
      rate.headers,
    );
  }

  const resp = formatGridResponse(
    grid,
    format,
    {
      text,
      font: font.id,
      fontName: font.name,
      palette,
      border,
    },
    {
      cacheControl: "public, max-age=86400, stale-while-revalidate=604800",
      title: `${text} (${font.name}) — ASCIIFIER`,
      transparentBg,
      rateHeaders: rate.headers,
    },
  );

  if (req.method === "HEAD") {
    return new Response(null, { status: resp.status, headers: resp.headers });
  }
  return resp;
};
