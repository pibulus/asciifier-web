// GET /api/v1/fonts — Public catalog of fonts, palettes, borders & museum categories
// Example: curl "https://asciifier.app/api/v1/fonts"

import { type FreshContext } from "$fresh/server.ts";
import { ASCII_MUSEUM_CATEGORIES } from "../../../utils/constants.ts";
import { asciiCollection } from "../../../utils/ascii-collection.ts";
import {
  API_V1_CORS,
  checkApiV1RateLimit,
  errorResponse,
  listPublicCatalogMeta,
  optionsResponse,
  resolveFormat,
} from "../../../utils/api-v1.ts";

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

  const catalog = listPublicCatalogMeta();
  const categories = ASCII_MUSEUM_CATEGORIES.map((c) => ({
    id: c.value,
    name: c.name,
    count: c.value === "all"
      ? asciiCollection.length
      : asciiCollection.filter((a) => a.category === c.value).length,
  }));

  const payload = {
    service: "asciifier.app",
    version: "v1",
    rateLimit: "60 req/min per IP",
    ...catalog,
    categories,
    examples: {
      plainText: "https://asciifier.app/api/v1/text?t=HELLO&font=doom",
      ansiText:
        "https://asciifier.app/api/v1/text?t=SHIPPED&font=ansi-shadow&fx=cyber&format=ansi",
      readmeSvg:
        "https://asciifier.app/api/v1/text?t=HELLO&font=ansi-no-delay&fx=asciifier&format=svg",
      randomArt: "https://asciifier.app/api/v1/art?cat=animals&format=ansi",
    },
  };

  const baseHeaders: Record<string, string> = {
    ...API_V1_CORS,
    ...rate.headers,
    "Cache-Control": "public, max-age=86400, stale-while-revalidate=604800",
    "Vary": "Accept",
  };

  const wantPlain = url.searchParams.get("format") === "plain" ||
    url.searchParams.get("format") === "txt";

  if (wantPlain) {
    const lines = [
      "ASCIIFIER API v1 — Fonts & Catalog",
      "==================================",
      "",
      `FONTS (${catalog.fonts.length}):`,
      ...catalog.fonts.map((f) =>
        `  ${f.id.padEnd(20)} [${f.kind.padEnd(6)}] ${f.name}`
      ),
      "",
      `PALETTES (${catalog.palettes.length}): ${
        catalog.palettes.map((p) => p.id).join(", ")
      }`,
      `BORDERS (${catalog.borders.length}): ${catalog.borders.join(", ")}`,
      `FORMATS: ${catalog.formats.join(", ")}`,
      `ART CATEGORIES: ${
        categories.map((c) => `${c.id}(${c.count})`).join(", ")
      }`,
      "",
    ].join("\n");

    return new Response(req.method === "HEAD" ? null : lines, {
      status: 200,
      headers: {
        ...baseHeaders,
        "Content-Type": "text/plain; charset=utf-8",
      },
    });
  }

  return new Response(
    req.method === "HEAD" ? null : JSON.stringify(payload, null, 2),
    {
      status: 200,
      headers: {
        ...baseHeaders,
        "Content-Type": "application/json; charset=utf-8",
      },
    },
  );
};
