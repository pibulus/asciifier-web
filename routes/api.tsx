import { Head } from "$fresh/runtime.ts";
import ApiPlayground from "../islands/ApiPlayground.tsx";

const ENDPOINTS = [
  {
    route: "GET /api/v1/text",
    summary: "Render a FIGlet or native ANSI color banner from plain text.",
    example:
      'curl "https://asciifier.app/api/v1/text?t=HELLO&font=ansi-shadow&fx=cyber&format=ansi"',
    params: [
      ["t / text", "Required. Banner phrase (1 to 32 chars)."],
      ["font", "Any of 42 curated fonts (default: doom). Case-insensitive."],
      [
        "fx / palette",
        "asciifier, softstack-neon, sunset, cyber, toxic, vapor, chrome, fire, amber, mono, original.",
      ],
      ["border", "none, single, double, round, block, stars."],
      ["width", "Optional max columns (24 to 140) for multi-word stacking."],
      ["bg", "Pass bg=transparent for transparent README SVGs."],
      ["format", "plain (default), ansi, json, svg, html, discord."],
    ],
  },
  {
    route: "GET /api/v1/art",
    summary:
      "Pull a curated BBS / ASCII museum piece by category, search, or exact ID.",
    example:
      'curl "https://asciifier.app/api/v1/art?cat=animals&fx=vapor&format=ansi"',
    params: [
      ["cat / category", "Filter museum category (default: all)."],
      ["q", "Optional keyword search (up to 40 chars)."],
      [
        "id",
        "Fetch a specific museum piece deterministically (edge-cached 24h).",
      ],
      ["fx / palette", "Colorize the piece with any of the 11 ANSI palettes."],
      ["border", "Optional frame: single, double, round, block, stars."],
      ["format", "plain (default), ansi, json, svg, html, discord."],
    ],
  },
  {
    route: "GET /api/v1/fonts",
    summary: "List all 42 fonts, 11 palettes, borders, and museum categories.",
    example: 'curl "https://asciifier.app/api/v1/fonts?format=plain"',
    params: [
      ["format", "json (default) or plain terminal table."],
    ],
  },
];

export default function ApiDocsPage() {
  return (
    <>
      <Head>
        <title>
          ASCIIFIER API • Free Zero-Key ASCII &amp; README SVG Endpoints
        </title>
        <meta
          name="description"
          content="Free zero-key curl API for 42 FIGlet and ANSI fonts, curated ASCII art, 24-bit terminal color, and GitHub README SVG banners."
        />
        <link rel="canonical" href="https://asciifier.app/api" />
      </Head>

      <div
        class="min-h-screen w-full font-mono px-4 sm:px-6 py-6 sm:py-10"
        style="background: #0A0B0F; color: #FFF7EE;"
      >
        <main id="main-content" class="max-w-4xl mx-auto space-y-6">
          {/* Top Bar */}
          <header
            class="flex flex-wrap items-center justify-between gap-3 pb-4 border-b"
            style="border-color: rgba(255, 180, 130, 0.25);"
          >
            <div>
              <a
                href="/"
                class="inline-block text-xs font-bold mb-2 hover:underline"
                style="color: #6EE7F9;"
              >
                ← back to asciifier.app
              </a>
              <h1
                class="text-xl sm:text-2xl font-black tracking-tight"
                style="color: #FFF7EE;"
              >
                ASCIIFIER PUBLIC API{" "}
                <span
                  class="text-xs align-middle px-2 py-0.5 rounded ml-1"
                  style="background: #FF6B9D; color: #0A0B0F;"
                >
                  v1 · zero keys
                </span>
              </h1>
              <p class="text-xs sm:text-sm mt-1" style="color: #C7BAD6;">
                Pull 42 FIGlet &amp; ANSI fonts, 24-bit color terminal headers,
                curated BBS art, and GitHub README SVGs straight from curl.
              </p>
            </div>
            <div
              class="text-[11px] px-3 py-2 rounded border"
              style="background: #10121A; border-color: rgba(255,255,255,0.14); color: #FFB482;"
            >
              <div>No signup · CORS *</div>
              <div>60 req/min per IP · Edge cached</div>
            </div>
          </header>

          {/* Interactive Live Builder */}
          <ApiPlayground />

          {/* Endpoints Cheat-Sheet */}
          <section class="space-y-4" aria-label="Endpoint Reference">
            {ENDPOINTS.map((ep) => (
              <article
                key={ep.route}
                class="rounded-lg border p-4 sm:p-5 space-y-3"
                style="background: #10121A; border-color: rgba(255,255,255,0.14);"
              >
                <div class="flex flex-wrap items-baseline justify-between gap-2">
                  <h2
                    class="text-sm sm:text-base font-black"
                    style="color: #FFB482;"
                  >
                    {ep.route}
                  </h2>
                </div>
                <p class="text-xs sm:text-sm" style="color: #D9CFE4;">
                  {ep.summary}
                </p>
                <pre
                  class="rounded border px-3 py-2 text-xs overflow-x-auto"
                  style="background: #07080C; border-color: rgba(110,231,249,0.22); color: #6EE7F9;"
                >
                  {ep.example}
                </pre>
                <dl class="grid grid-cols-1 sm:grid-cols-[140px_1fr] gap-y-1.5 gap-x-3 text-xs pt-1">
                  {ep.params.map(([param, desc]) => (
                    <>
                      <dt class="font-bold" style="color: #FF6B9D;">
                        {param}
                      </dt>
                      <dd style="color: #D0C5DC;">{desc}</dd>
                    </>
                  ))}
                </dl>
              </article>
            ))}
          </section>

          {/* Quick Recipes */}
          <section
            aria-label="Quick recipes"
            class="rounded-lg border p-4 sm:p-5 space-y-3"
            style="background: #10121A; border-color: rgba(255,255,255,0.14);"
          >
            <h2
              class="text-xs sm:text-sm font-black uppercase tracking-widest"
              style="color: #FF6B9D;"
            >
              ▸ DROP-IN RECIPES
            </h2>
            <div class="space-y-2.5 text-xs">
              <div>
                <p class="mb-1" style="color: #FFB482;">
                  Terminal MOTD (.zshrc / CI step):
                </p>
                <pre
                  class="rounded border px-3 py-2 overflow-x-auto"
                  style="background: #07080C; border-color: rgba(255,255,255,0.12); color: #6EE7F9;"
                >
                  {`curl -fsS "https://asciifier.app/api/v1/text?t=READY&font=ansi-no-delay&fx=cyber&format=ansi"`}
                </pre>
              </div>
              <div>
                <p class="mb-1" style="color: #FFB482;">
                  GitHub README live SVG banner:
                </p>
                <pre
                  class="rounded border px-3 py-2 overflow-x-auto"
                  style="background: #07080C; border-color: rgba(255,255,255,0.12); color: #6EE7F9;"
                >
                  {`![My Project](https://asciifier.app/api/v1/text?t=MY+APP&font=doom&fx=asciifier&format=svg)`}
                </pre>
              </div>
            </div>
          </section>

          <footer
            class="pt-4 border-t flex flex-wrap items-center justify-between gap-2 text-xs"
            style="border-color: rgba(255,255,255,0.12); color: #A99FB4;"
          >
            <span>
              Made by{" "}
              <a
                href="https://madebypablo.app"
                class="font-bold hover:underline"
                style="color: #FF6B9D;"
              >
                Pablo
              </a>{" "}
              in Melbourne · zero tracking, zero keys
            </span>
            <a
              href="/"
              class="font-bold hover:underline"
              style="color: #6EE7F9;"
            >
              open terminal studio →
            </a>
          </footer>
        </main>
      </div>
    </>
  );
}
