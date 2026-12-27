import {
  assert,
  assertEquals,
} from "https://deno.land/std@0.216.0/assert/mod.ts";
import { handler as textHandler } from "../routes/api/v1/text.ts";
import { handler as artHandler } from "../routes/api/v1/art.ts";
import { handler as fontsHandler } from "../routes/api/v1/fonts.ts";
import {
  API_V1_RATE_LIMIT,
  resetApiV1RateLimitForTests,
} from "../utils/api-v1.ts";
import { asciiCollection } from "../utils/ascii-collection.ts";

Deno.test("GET /api/v1/text renders plain FIGlet banner with edge caching and CORS", async () => {
  resetApiV1RateLimitForTests();
  const req = new Request(
    "https://asciifier.app/api/v1/text?t=HELLO&font=doom",
  );
  const res = await textHandler(req);
  assertEquals(res.status, 200);
  assertEquals(res.headers.get("access-control-allow-origin"), "*");
  assert(res.headers.get("cache-control")?.includes("max-age=86400"));
  assertEquals(res.headers.get("content-type"), "text/plain; charset=utf-8");

  const body = await res.text();
  assert(body.split("\n").length >= 5);
  assert(!body.includes("\x1b["), "plain format should not contain ANSI codes");
});

Deno.test("GET /api/v1/text supports native ANSI fonts, truecolor ANSI, borders & aliases", async () => {
  resetApiV1RateLimitForTests();
  const req = new Request(
    "https://asciifier.app/api/v1/text?t=SHIP&font=ansi-no-delay&fx=cyberpunk&border=round&format=ansi",
  );
  const res = await textHandler(req);
  assertEquals(res.status, 200);
  const body = await res.text();
  assert(body.includes("\x1b[38;2;"), "ansi format emits 24-bit color codes");
  assert(body.includes("╭") && body.includes("╯"), "round border applied");
});

Deno.test("GET /api/v1/text format=svg returns valid escaped README SVG with script-proof CSP", async () => {
  resetApiV1RateLimitForTests();
  const req = new Request(
    "https://asciifier.app/api/v1/text?t=%3Cscript%3E&font=standard&fx=vapor&format=svg",
  );
  const res = await textHandler(req);
  assertEquals(res.status, 200);
  assertEquals(res.headers.get("content-type"), "image/svg+xml; charset=utf-8");
  assertEquals(
    res.headers.get("cross-origin-resource-policy"),
    "cross-origin",
  );
  assert(
    res.headers.get("content-security-policy")?.includes("default-src 'none'"),
  );

  const svg = await res.text();
  assert(svg.startsWith("<svg "));
  assert(svg.includes('xml:space="preserve"'));
  assert(!svg.includes("<script>"), "raw script tag must be escaped");
  assert(svg.includes("&lt;script&gt;"));
});

Deno.test("GET /api/v1/text format=json, discord, html & validation errors", async () => {
  resetApiV1RateLimitForTests();

  const missing = await textHandler(
    new Request("https://asciifier.app/api/v1/text?format=json"),
  );
  assertEquals(missing.status, 400);

  const tooLong = await textHandler(
    new Request(
      `https://asciifier.app/api/v1/text?t=${"A".repeat(60)}&format=json`,
    ),
  );
  assertEquals(tooLong.status, 400);

  const jsonRes = await textHandler(
    new Request(
      "https://asciifier.app/api/v1/text?t=OK&font=slant&format=json",
    ),
  );
  assertEquals(jsonRes.status, 200);
  const data = await jsonRes.json();
  assertEquals(data.font, "slant");
  assert(data.width > 0 && data.height > 0);
  assert(typeof data.art === "string" && data.art.length > 10);
  assert(data.ansi.includes("\x1b["));

  const discRes = await textHandler(
    new Request("https://asciifier.app/api/v1/text?t=HI&format=discord"),
  );
  assertEquals(discRes.status, 200);
  assert((await discRes.text()).startsWith("```ansi\n"));

  const optRes = await textHandler(
    new Request("https://asciifier.app/api/v1/text", { method: "OPTIONS" }),
  );
  assertEquals(optRes.status, 204);
});

Deno.test("GET /api/v1/art serves deterministic id (cached) and random museum draws (no-store)", async () => {
  resetApiV1RateLimitForTests();
  const sample = asciiCollection[0];

  const byId = artHandler(
    new Request(
      `https://asciifier.app/api/v1/art?id=${
        encodeURIComponent(sample.id)
      }&format=json`,
    ),
  );
  assertEquals(byId.status, 200);
  assert(byId.headers.get("cache-control")?.includes("max-age=86400"));
  const body = await byId.json();
  assertEquals(body.id, sample.id);
  assertEquals(body.title, sample.title);

  const randomRes = artHandler(
    new Request("https://asciifier.app/api/v1/art?cat=all&format=plain"),
  );
  assertEquals(randomRes.status, 200);
  assertEquals(randomRes.headers.get("cache-control"), "no-store");
  assert((await randomRes.text()).trim().length > 10);

  const notFound = artHandler(
    new Request(
      "https://asciifier.app/api/v1/art?id=does-not-exist&format=json",
    ),
  );
  assertEquals(notFound.status, 404);
});

Deno.test("GET /api/v1/fonts lists curated fonts, palettes, borders, and categories", async () => {
  resetApiV1RateLimitForTests();
  const jsonRes = fontsHandler(
    new Request("https://asciifier.app/api/v1/fonts"),
  );
  assertEquals(jsonRes.status, 200);
  const data = await jsonRes.json();
  assertEquals(data.fonts.length, 42);
  assertEquals(data.palettes.length, 11);
  assert(data.borders.includes("round"));

  const plainRes = fontsHandler(
    new Request("https://asciifier.app/api/v1/fonts?format=plain"),
  );
  assertEquals(plainRes.status, 200);
  const txt = await plainRes.text();
  assert(txt.includes("ASCIIFIER API v1"));
  assert(txt.includes("ansi-shadow"));
});

Deno.test("API v1 enforces per-IP 60 req/min rate limit with Retry-After", () => {
  resetApiV1RateLimitForTests();
  const makeReq = () =>
    new Request("https://asciifier.app/api/v1/fonts", {
      headers: { "cf-connecting-ip": "203.0.113.42" },
    });

  for (let i = 0; i < API_V1_RATE_LIMIT; i++) {
    const res = fontsHandler(makeReq());
    assertEquals(res.status, 200);
  }
  const blocked = fontsHandler(makeReq());
  assertEquals(blocked.status, 429);
  assert(Number(blocked.headers.get("retry-after")) >= 1);
  resetApiV1RateLimitForTests();
});
