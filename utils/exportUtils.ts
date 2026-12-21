// ===================================================================
// EXPORT UTILITIES - Unified Multi-Format Export Engine
// ===================================================================
// Supports: Plain Text, HTML Markup, PNG (Copy & Save),
// Discord Colored ANSI (```ansi), Bash (echo -e), and Python scripts.

import { toPng } from "html-to-image";
import { sounds } from "./sounds.ts";
import { analytics } from "./analytics.ts";
import { escapeHtml } from "./html.ts";
import {
  type AnsiArtGrid,
  type AnsiCell,
  gridToBashScript,
  gridToDiscordAnsi,
  gridToGmailHtml,
  gridToPythonScript,
  gridToStandaloneHtml,
} from "./ansi-engine.ts";

const ESCAPE_CHAR = String.fromCharCode(27);
const ANSI_ESCAPE_PATTERN = new RegExp(`${ESCAPE_CHAR}\\[[0-9;]*m`, "g");

export type CopyFormat =
  | "smart"
  | "email-light"
  | "plain"
  | "html"
  | "png"
  | "discord"
  | "bash"
  | "python";

/**
 * Convert plain text + optional inline-styled HTML spans into an AnsiArtGrid
 * so Image→ASCII, Gallery, and Text→ASCII all share identical multi-format exports.
 */
export function htmlOrTextToGrid(
  plainText: string,
  htmlContent?: string,
  defaultColor = "#2BFF88",
): AnsiArtGrid {
  const cleanPlain = plainText.replace(ANSI_ESCAPE_PATTERN, "");
  if (!htmlContent || !htmlContent.includes("<span")) {
    const lines = cleanPlain.replace(/\r/g, "").split("\n");
    const cells: AnsiCell[][] = lines.map((line) =>
      Array.from(line).map((char) =>
        char === " " ? { char } : { char, fg: defaultColor }
      )
    );
    const width = cells.reduce((m, r) => Math.max(m, r.length), 0);
    return {
      cells,
      plain: cleanPlain,
      width,
      height: cells.length,
      hasNativeColor: false,
    };
  }

  // Parse span runs line-by-line (fast, works in both browser and Deno tests)
  const htmlLines = htmlContent.replace(/\r/g, "").split("\n");
  const spanRegex = /<span[^>]*style="([^"]*)"[^>]*>([\s\S]*?)<\/span>/gi;
  const cells: AnsiCell[][] = [];

  for (const hLine of htmlLines) {
    const row: AnsiCell[] = [];
    let lastIndex = 0;
    let match: RegExpExecArray | null;
    spanRegex.lastIndex = 0;

    while ((match = spanRegex.exec(hLine)) !== null) {
      if (match.index > lastIndex) {
        const plainSeg = decodeBasicEntities(
          hLine.slice(lastIndex, match.index).replace(/<[^>]*>/g, ""),
        );
        for (const ch of plainSeg) {
          row.push(ch === " " ? { char: " " } : { char: ch, fg: defaultColor });
        }
      }

      const styleStr = match[1];
      const fgMatch = /(?:^|;|\s)color:\s*([^;]+)/i.exec(styleStr);
      const bgMatch = /background(?:-color)?:\s*([^;]+)/i.exec(styleStr);
      const fg = fgMatch ? cssColorToHex(fgMatch[1].trim()) : defaultColor;
      const bg = bgMatch ? cssColorToHex(bgMatch[1].trim()) : undefined;
      const textSeg = decodeBasicEntities(match[2].replace(/<[^>]*>/g, ""));

      for (const ch of textSeg) {
        row.push({
          char: ch,
          fg: ch === " " && !bg ? undefined : fg,
          bg,
        });
      }
      lastIndex = spanRegex.lastIndex;
    }

    if (lastIndex < hLine.length) {
      const tail = decodeBasicEntities(
        hLine.slice(lastIndex).replace(/<[^>]*>/g, ""),
      );
      for (const ch of tail) {
        row.push(ch === " " ? { char: " " } : { char: ch, fg: defaultColor });
      }
    }

    cells.push(row);
  }

  const width = cells.reduce((m, r) => Math.max(m, r.length), 0);
  const plain = cells.map((r) => r.map((c) => c.char).join("")).join("\n");
  return {
    cells,
    plain,
    width,
    height: cells.length,
    hasNativeColor: true,
  };
}

function decodeBasicEntities(str: string): string {
  return str
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">")
    .replaceAll("&amp;", "&")
    .replaceAll("&quot;", '"')
    .replaceAll("&#39;", "'")
    .replaceAll("&nbsp;", " ");
}

function cssColorToHex(color: string): string {
  if (/^#[0-9a-f]{6}$/i.test(color)) return color.toUpperCase();
  if (/^#[0-9a-f]{3}$/i.test(color)) {
    return (
      "#" +
      color
        .slice(1)
        .split("")
        .map((c) => c + c)
        .join("")
        .toUpperCase()
    );
  }

  const rgbMatch = /^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i.exec(color);
  if (rgbMatch) {
    const [r, g, b] = [
      Number(rgbMatch[1]),
      Number(rgbMatch[2]),
      Number(rgbMatch[3]),
    ];
    return (
      "#" +
      [r, g, b]
        .map((v) =>
          Math.max(0, Math.min(255, Math.round(v)))
            .toString(16)
            .padStart(2, "0")
        )
        .join("")
        .toUpperCase()
    );
  }

  const hslMatch = /^hsl\(\s*([\d.-]+)\s*,\s*([\d.-]+)%\s*,\s*([\d.-]+)%\s*\)/i
    .exec(color);
  if (hslMatch) {
    return hslToHex(
      Number(hslMatch[1]),
      Number(hslMatch[2]),
      Number(hslMatch[3]),
    );
  }

  return "#2BFF88";
}

function hslToHex(h: number, s: number, l: number): string {
  const hue = ((h % 360) + 360) % 360;
  const sat = Math.max(0, Math.min(100, s)) / 100;
  const lig = Math.max(0, Math.min(100, l)) / 100;
  const c = (1 - Math.abs(2 * lig - 1)) * sat;
  const x = c * (1 - Math.abs(((hue / 60) % 2) - 1));
  const m = lig - c / 2;
  let r = 0,
    g = 0,
    b = 0;
  if (hue < 60) [r, g, b] = [c, x, 0];
  else if (hue < 120) [r, g, b] = [x, c, 0];
  else if (hue < 180) [r, g, b] = [0, c, x];
  else if (hue < 240) [r, g, b] = [0, x, c];
  else if (hue < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];

  return (
    "#" +
    [r + m, g + m, b + m]
      .map((v) =>
        Math.max(0, Math.min(255, Math.round(v * 255)))
          .toString(16)
          .padStart(2, "0")
      )
      .join("")
      .toUpperCase()
  );
}

/**
 * Render an AnsiArtGrid directly onto a crisp high-DPI canvas PNG Blob.
 */
export function renderGridToPngBlob(
  grid: AnsiArtGrid,
  options: {
    background?: string;
    defaultFg?: string;
    glow?: boolean;
    fontSize?: number;
  } = {},
): Promise<Blob | null> {
  if (typeof document === "undefined" || grid.cells.length === 0) {
    return Promise.resolve(null);
  }

  const fontSize = options.fontSize ?? (grid.width > 90 ? 12 : 16);
  const scale = 2;
  const bg = options.background ?? "#0D0B14";
  const defaultFg = options.defaultFg ?? "#2BFF88";
  const fontSpec =
    `700 ${fontSize}px "JetBrains Mono", Menlo, Consolas, monospace`;

  const measureCanvas = document.createElement("canvas");
  const mCtx = measureCanvas.getContext("2d");
  if (!mCtx) return Promise.resolve(null);
  mCtx.font = fontSpec;
  const charW = Math.max(fontSize * 0.6, mCtx.measureText("M").width);
  const lineH = Math.ceil(fontSize * 1.24);

  const padX = 28;
  const padY = 24;
  const width = Math.max(120, Math.ceil(grid.width * charW + padX * 2));
  const height = Math.max(80, Math.ceil(grid.height * lineH + padY * 2));

  const canvas = document.createElement("canvas");
  canvas.width = width * scale;
  canvas.height = height * scale;
  const ctx = canvas.getContext("2d");
  if (!ctx) return Promise.resolve(null);

  ctx.scale(scale, scale);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Subtle CRT vignette border
  ctx.strokeStyle = "rgba(255, 79, 163, 0.22)";
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, width - 2, height - 2);

  ctx.font = fontSpec;
  ctx.textBaseline = "top";

  for (let y = 0; y < grid.cells.length; y++) {
    const row = grid.cells[y];
    const py = padY + y * lineH;
    for (let x = 0; x < row.length; x++) {
      const cell = row[x];
      const px = padX + x * charW;

      if (cell.bg) {
        ctx.fillStyle = cell.bg;
        ctx.fillRect(px, py, Math.ceil(charW + 0.5), lineH);
      }

      if (cell.char !== " ") {
        const fg = cell.fg || defaultFg;
        ctx.fillStyle = fg;
        if (options.glow) {
          ctx.shadowColor = fg;
          ctx.shadowBlur = 6;
        } else {
          ctx.shadowBlur = 0;
        }
        ctx.fillText(cell.char, px, py);
      }
    }
  }

  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), "image/png");
  });
}

export interface CopyResult {
  ok: boolean;
  label: string;
  warning?: string;
}

/**
 * Write dual-MIME rich HTML + plain text to clipboard so pasting into Gmail,
 * Apple Mail, Notes, Docs, or Notion preserves monospace alignment & spacing,
 * while pasting into Terminal or code editors inserts pure raw ASCII.
 */
async function writeRichToClipboard(
  plainText: string,
  richHtml: string,
): Promise<boolean> {
  if (
    typeof ClipboardItem !== "undefined" &&
    navigator.clipboard &&
    navigator.clipboard.write
  ) {
    try {
      await navigator.clipboard.write([
        new ClipboardItem({
          "text/plain": new Blob([plainText], { type: "text/plain" }),
          "text/html": new Blob([richHtml], { type: "text/html" }),
        }),
      ]);
      return true;
    } catch {
      // Fall through to execCommand rich copy fallback
    }
  }

  if (typeof document !== "undefined") {
    try {
      const holder = document.createElement("div");
      holder.contentEditable = "true";
      holder.style.position = "fixed";
      holder.style.left = "-9999px";
      holder.style.top = "0";
      holder.innerHTML = richHtml;
      document.body.appendChild(holder);
      const range = document.createRange();
      range.selectNodeContents(holder);
      const sel = globalThis.getSelection?.();
      sel?.removeAllRanges();
      sel?.addRange(range);
      const ok = document.execCommand("copy");
      sel?.removeAllRanges();
      document.body.removeChild(holder);
      if (ok) return true;
    } catch {
      // Fall back to plain text
    }
  }

  await writeTextToClipboard(plainText);
  return false;
}

/**
 * Copy ASCII / ANSI art in any format:
 * Smart (Gmail/Apps rich + plain), Email Ink (light paper), Plain Text,
 * HTML source, PNG Image, Discord Colored ANSI, Bash Script, Python Script.
 */
export async function copyFormatted(
  format: CopyFormat,
  plainText: string,
  options: {
    htmlContent?: string;
    grid?: AnsiArtGrid | null;
    filename?: string;
    title?: string;
    glow?: boolean;
  } = {},
): Promise<CopyResult> {
  const grid = options.grid ??
    htmlOrTextToGrid(plainText, options.htmlContent);

  try {
    if (format === "smart" || format === "email-light") {
      analytics.trackExport(format);
      const richHtml = gridToGmailHtml(grid, {
        mode: format === "email-light" ? "light" : "dark",
        title: options.title || options.filename || "ASCIIFIER Art",
      });
      const usedRich = await writeRichToClipboard(grid.plain, richHtml);
      sounds.copy();
      return {
        ok: true,
        label: usedRich
          ? format === "email-light"
            ? "Copied for email (ink on white)"
            : "Copied — paste into Gmail, Notes, or code"
          : "Plain text copied",
      };
    }

    if (format === "png") {
      analytics.trackExport("png");
      const blob = await renderGridToPngBlob(grid, {
        glow: options.glow ?? true,
      });
      if (!blob) {
        sounds.error();
        return { ok: false, label: "PNG failed" };
      }

      if (
        typeof ClipboardItem !== "undefined" &&
        navigator.clipboard &&
        navigator.clipboard.write
      ) {
        try {
          await navigator.clipboard.write([
            new ClipboardItem({ "image/png": blob }),
          ]);
          sounds.copy();
          return { ok: true, label: "PNG copied" };
        } catch {
          // Fall back to direct PNG download if browser denies image clipboard
        }
      }

      triggerBlobDownload(blob, `${options.filename || "ascii-art"}.png`);
      sounds.success();
      return { ok: true, label: "PNG saved" };
    }

    let textPayload = "";
    let label = "Copied";
    let warning: string | undefined;

    switch (format) {
      case "plain": {
        analytics.trackExport("plain");
        textPayload = grid.plain;
        label = "Plain text copied";
        break;
      }
      case "html": {
        analytics.trackExport("html");
        textPayload = gridToStandaloneHtml(
          grid,
          options.title || options.filename || "ASCIIFIER Art",
        );
        label = "HTML copied";
        break;
      }
      case "discord": {
        analytics.trackExport("discord");
        const exported = gridToDiscordAnsi(grid);
        textPayload = exported.text;
        label = exported.fitsDiscord
          ? `Discord ANSI copied (${exported.charCount}/2000)`
          : `Copied (${exported.charCount} chars — over Discord 2,000 limit)`;
        if (!exported.fitsDiscord) {
          warning = "Over Discord's 2,000-char limit — try a shorter phrase";
        }
        break;
      }
      case "bash": {
        analytics.trackExport("bash");
        textPayload = gridToBashScript(grid);
        label = "Bash script copied";
        break;
      }
      case "python": {
        analytics.trackExport("python");
        textPayload = gridToPythonScript(grid);
        label = "Python script copied";
        break;
      }
    }

    await writeTextToClipboard(textPayload);
    sounds.copy();
    return { ok: true, label, warning };
  } catch (err) {
    console.error(`Copy (${format}) failed:`, err);
    sounds.error();
    return { ok: false, label: "Copy failed" };
  }
}

async function writeTextToClipboard(text: string): Promise<void> {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    await navigator.clipboard.writeText(text);
    return;
  }
  const ta = document.createElement("textarea");
  ta.value = text;
  ta.style.position = "fixed";
  ta.style.left = "-9999px";
  document.body.appendChild(ta);
  ta.select();
  document.execCommand("copy");
  document.body.removeChild(ta);
}

function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/**
 * Legacy helper kept for compatibility with any existing call sites.
 */
export async function copyToClipboard(
  plainText: string,
  htmlContent: string,
  format: "plain" | "email" | "message" = "email",
): Promise<boolean> {
  if (format === "plain") {
    const res = await copyFormatted("plain", plainText, { htmlContent });
    return res.ok;
  }
  if (format === "message") {
    const res = await copyFormatted("discord", plainText, { htmlContent });
    return res.ok;
  }
  const cleanText = plainText.replace(ANSI_ESCAPE_PATTERN, "");
  const htmlToCopy = htmlContent.includes("<span")
    ? `<pre style="font-family: 'JetBrains Mono', Menlo, monospace; white-space: pre; line-height: 1.2; font-size: 12px; margin: 0; background: #0d0b14; color: #2bff88; padding: 12px; border-radius: 8px;">${htmlContent}</pre>`
    : `<pre style="font-family: 'JetBrains Mono', Menlo, monospace; white-space: pre; line-height: 1.2; font-size: 12px; margin: 0;">${
      escapeHtml(cleanText)
    }</pre>`;

  try {
    if (navigator.clipboard && navigator.clipboard.write) {
      await navigator.clipboard.write([
        new ClipboardItem({
          "text/plain": new Blob([cleanText], { type: "text/plain" }),
          "text/html": new Blob([htmlToCopy], { type: "text/html" }),
        }),
      ]);
    } else {
      await writeTextToClipboard(cleanText);
    }
    sounds.copy();
    return true;
  } catch {
    await writeTextToClipboard(cleanText);
    sounds.copy();
    return true;
  }
}

/**
 * Download ASCII art as a plain text file
 */
export function downloadText(
  content: string,
  htmlContent: string,
  filename: string = "ascii-art",
): void {
  analytics.trackExport("text");
  let plainText = content;
  if (htmlContent && htmlContent.includes("<span") && !plainText) {
    const tempDiv = document.createElement("div");
    tempDiv.innerHTML = htmlContent;
    plainText = tempDiv.textContent || tempDiv.innerText || "";
  }
  plainText = plainText.replace(ANSI_ESCAPE_PATTERN, "");
  const blob = new Blob([plainText], { type: "text/plain;charset=utf-8" });
  triggerBlobDownload(blob, `${filename}.txt`);
  sounds.success();
}

/**
 * Download ASCII / ANSI art as a crisp PNG image.
 * Prefers direct Retina canvas rendering when grid or content is provided,
 * falling back to html-to-image DOM capture if needed.
 */
export async function downloadPNG(
  asciiElementSelector: string = ".ascii-display",
  filename: string = "ascii-art",
  grid?: AnsiArtGrid | null,
  glow = true,
): Promise<void> {
  analytics.trackExport("png");

  try {
    if (grid !== undefined) {
      if (grid && grid.cells.length > 0) {
        const blob = await renderGridToPngBlob(grid, { glow });
        if (blob) {
          await shareOrDownloadBlob(blob, `${filename}.png`);
          sounds.success();
          return;
        }
      }
      sounds.error();
      return;
    }

    const asciiElement = document.querySelector(
      asciiElementSelector,
    ) as HTMLElement | null;
    if (!asciiElement) {
      sounds.error();
      return;
    }

    const dataUrl = await toPng(asciiElement, {
      cacheBust: true,
      pixelRatio: 2,
      backgroundColor: "#0D0B14",
    });
    const blob = await fetch(dataUrl).then((res) => res.blob());
    await shareOrDownloadBlob(blob, `${filename}.png`);
    sounds.success();
  } catch (error) {
    console.error("Error generating PNG:", error);
    sounds.error();
  }
}

async function shareOrDownloadBlob(
  blob: Blob,
  filename: string,
): Promise<void> {
  if (
    navigator.share && /iPhone|iPad|iPod|Android/i.test(navigator.userAgent)
  ) {
    try {
      const file = new File([blob], filename, { type: "image/png" });
      await navigator.share({
        files: [file],
        title: "ASCIIFIER Art",
      });
      return;
    } catch {
      // Fall back to download
    }
  }
  triggerBlobDownload(blob, filename);
}
