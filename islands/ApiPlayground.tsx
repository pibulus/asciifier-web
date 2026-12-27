// ===================================================================
// API PLAYGROUND ISLAND - Live Interactive Sandbox for /api/v1
// ===================================================================

import { useMemo, useState } from "preact/hooks";
import { ANSI_PALETTES, BORDER_OPTIONS } from "../utils/ansi-engine.ts";
import { CURATED_FONTS } from "../utils/figlet-engine.ts";
import { showToast } from "../components/Toast.tsx";

const FEATURED_FONTS = CURATED_FONTS.filter((f) =>
  [
    "doom",
    "ansi-shadow",
    "ansi-no-delay",
    "slant",
    "ansi-regular",
    "dos-rebel",
    "ansi-cyber-grid",
    "ansi-chrome-wave",
    "standard",
    "small",
    "larry-3d",
    "graffiti",
    "chunky",
    "isometric1",
  ].includes(f.id)
);

const FORMAT_OPTIONS = [
  { id: "svg", label: "svg (README)" },
  { id: "ansi", label: "ansi (24-bit)" },
  { id: "plain", label: "plain (UTF-8)" },
  { id: "json", label: "json" },
  { id: "discord", label: "discord" },
  { id: "html", label: "html" },
] as const;

export default function ApiPlayground() {
  const [text, setText] = useState("SHIPPED");
  const [font, setFont] = useState("ansi-shadow");
  const [palette, setPalette] = useState("asciifier");
  const [border, setBorder] = useState("none");
  const [format, setFormat] = useState<string>("ansi");
  const [artSeed, setArtSeed] = useState(0);

  const queryParams = useMemo(() => {
    const p = new URLSearchParams();
    p.set("t", text.trim() || "HELLO");
    p.set("font", font);
    if (palette !== "asciifier") p.set("fx", palette);
    if (border !== "none") p.set("border", border);
    return p;
  }, [text, font, palette, border]);

  const svgPreviewPath = useMemo(() => {
    const p = new URLSearchParams(queryParams);
    p.set("format", "svg");
    return `/api/v1/text?${p.toString()}`;
  }, [queryParams]);

  const fullApiUrl = useMemo(() => {
    const p = new URLSearchParams(queryParams);
    if (format !== "plain") p.set("format", format);
    return `https://asciifier.app/api/v1/text?${p.toString()}`;
  }, [queryParams, format]);

  const fullSvgUrl = useMemo(() => {
    const p = new URLSearchParams(queryParams);
    p.set("format", "svg");
    return `https://asciifier.app/api/v1/text?${p.toString()}`;
  }, [queryParams]);

  const curlCmd = `curl "${fullApiUrl}"`;
  const readmeMd = `![${text.trim() || "ASCIIFIER"}](${fullSvgUrl})`;

  const copyText = async (val: string, label: string) => {
    try {
      await navigator.clipboard.writeText(val);
      showToast(`Copied ${label}`, "success");
    } catch {
      showToast("Copy failed (select and copy manually)", "error");
    }
  };

  return (
    <section
      aria-label="Live API Builder"
      class="rounded-lg border p-4 sm:p-5 space-y-4 font-mono"
      style="background: #10121A; border-color: rgba(255, 107, 157, 0.35);"
    >
      <div class="flex flex-wrap items-center justify-between gap-2">
        <h2
          class="text-xs sm:text-sm font-black uppercase tracking-widest"
          style="color: #FF6B9D;"
        >
          ▸ LIVE BUILDER
        </h2>
        <span class="text-[11px]" style="color: #B4A7C4;">
          Rendered live by GET /api/v1/text
        </span>
      </div>

      {/* Controls */}
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 text-xs">
        <label class="flex flex-col gap-1">
          <span
            class="text-[10px] uppercase tracking-wider"
            style="color: #FFB482;"
          >
            text (max 32)
          </span>
          <input
            type="text"
            maxLength={32}
            value={text}
            onInput={(e) => setText((e.target as HTMLInputElement).value)}
            placeholder="HELLO"
            class="px-2.5 py-2 rounded border font-mono text-sm font-bold focus:outline-none"
            style="background: #0A0B0F; border-color: rgba(255,255,255,0.18); color: #FFF7EE;"
          />
        </label>

        <label class="flex flex-col gap-1">
          <span
            class="text-[10px] uppercase tracking-wider"
            style="color: #FFB482;"
          >
            font (42 total)
          </span>
          <select
            value={font}
            onChange={(e) => setFont((e.target as HTMLSelectElement).value)}
            class="px-2.5 py-2 rounded border font-mono text-xs font-bold focus:outline-none"
            style="background: #0A0B0F; border-color: rgba(255,255,255,0.18); color: #FFF7EE;"
          >
            {FEATURED_FONTS.map((f) => (
              <option key={f.id} value={f.id}>
                {f.name} ({f.id})
              </option>
            ))}
          </select>
        </label>

        <label class="flex flex-col gap-1">
          <span
            class="text-[10px] uppercase tracking-wider"
            style="color: #FFB482;"
          >
            palette (fx)
          </span>
          <select
            value={palette}
            onChange={(e) => setPalette((e.target as HTMLSelectElement).value)}
            class="px-2.5 py-2 rounded border font-mono text-xs font-bold focus:outline-none"
            style="background: #0A0B0F; border-color: rgba(255,255,255,0.18); color: #FFF7EE;"
          >
            {ANSI_PALETTES.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} ({p.id})
              </option>
            ))}
          </select>
        </label>

        <label class="flex flex-col gap-1">
          <span
            class="text-[10px] uppercase tracking-wider"
            style="color: #FFB482;"
          >
            border
          </span>
          <select
            value={border}
            onChange={(e) => setBorder((e.target as HTMLSelectElement).value)}
            class="px-2.5 py-2 rounded border font-mono text-xs font-bold focus:outline-none"
            style="background: #0A0B0F; border-color: rgba(255,255,255,0.18); color: #FFF7EE;"
          >
            {BORDER_OPTIONS.map((b) => (
              <option key={b.value} value={b.value}>
                {b.name.toLowerCase()}
              </option>
            ))}
          </select>
        </label>

        <label class="flex flex-col gap-1">
          <span
            class="text-[10px] uppercase tracking-wider"
            style="color: #FFB482;"
          >
            curl format
          </span>
          <select
            value={format}
            onChange={(e) => setFormat((e.target as HTMLSelectElement).value)}
            class="px-2.5 py-2 rounded border font-mono text-xs font-bold focus:outline-none"
            style="background: #0A0B0F; border-color: rgba(255,255,255,0.18); color: #FFF7EE;"
          >
            {FORMAT_OPTIONS.map((opt) => (
              <option key={opt.id} value={opt.id}>
                {opt.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      {/* Live SVG Preview straight from the API */}
      <div
        class="rounded border p-3 overflow-x-auto flex items-center justify-center min-h-[120px]"
        style="background: #07080C; border-color: rgba(255,255,255,0.12);"
      >
        <img
          src={svgPreviewPath}
          alt={`Live ASCIIFIER API preview for ${text || "HELLO"}`}
          class="max-w-full h-auto block"
        />
      </div>

      {/* Copyable curl + README Markdown */}
      <div class="space-y-2 text-xs">
        <div
          class="flex items-center justify-between gap-2 rounded border px-3 py-2"
          style="background: #0A0B0F; border-color: rgba(110, 231, 249, 0.28);"
        >
          <code
            class="overflow-x-auto whitespace-nowrap"
            style="color: #6EE7F9;"
          >
            {curlCmd}
          </code>
          <button
            type="button"
            onClick={() => copyText(curlCmd, "curl command")}
            class="shrink-0 px-2.5 py-1 rounded font-bold text-[11px]"
            style="background: #6EE7F9; color: #0A0B0F;"
          >
            Copy curl
          </button>
        </div>

        <div
          class="flex items-center justify-between gap-2 rounded border px-3 py-2"
          style="background: #0A0B0F; border-color: rgba(255, 180, 130, 0.28);"
        >
          <code
            class="overflow-x-auto whitespace-nowrap"
            style="color: #FFB482;"
          >
            {readmeMd}
          </code>
          <button
            type="button"
            onClick={() => copyText(readmeMd, "README SVG markdown")}
            class="shrink-0 px-2.5 py-1 rounded font-bold text-[11px]"
            style="background: #FFB482; color: #0A0B0F;"
          >
            Copy README
          </button>
        </div>
      </div>

      {/* Random Museum Piece Demo */}
      <div
        class="pt-3 border-t flex flex-col gap-2.5"
        style="border-color: rgba(255,255,255,0.1);"
      >
        <div class="flex flex-wrap items-center justify-between gap-2">
          <span class="text-xs font-bold" style="color: #FFF7EE;">
            Random Museum Pull <code style="color: #6EE7F9;">/api/v1/art</code>
          </span>
          <button
            type="button"
            onClick={() => setArtSeed((s) => s + 1)}
            class="px-3 py-1 rounded font-bold text-xs"
            style="background: #FF6B9D; color: #0A0B0F;"
          >
            Roll museum art ↻
          </button>
        </div>
        {artSeed > 0 && (
          <div
            class="rounded border p-3 overflow-x-auto flex items-center justify-center"
            style="background: #07080C; border-color: rgba(255,255,255,0.12);"
          >
            <img
              src={`/api/v1/art?fx=${
                encodeURIComponent(palette)
              }&format=svg&r=${artSeed}`}
              alt="Random museum piece rendered by ASCIIFIER API"
              class="max-w-full h-auto block"
            />
          </div>
        )}
      </div>
    </section>
  );
}
