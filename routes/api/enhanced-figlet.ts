import { FreshContext } from "$fresh/server.ts";
import { escapeHtml } from "../../utils/html.ts";

interface AsciiArtRequest {
  text: string;
  font?: string;
  style?:
    | "bold"
    | "italic"
    | "underline"
    | "framed"
    | "encircled"
    | "overline"
    | "blink"
    | "inverse";
  color?: string; // Color name or hex
  borderStyle?: "none" | "single" | "double" | "block" | "angles" | "round";
  effect?:
    | "none"
    | "rainbow"
    | "fire"
    | "ocean"
    | "unicorn"
    | "matrix"
    | "metal"
    | "chrome"
    | "angel"
    | "sunrise"
    | "cyberpunk"
    | "vaporwave"
    | "neon"
    | "poison";
  width?: number; // Control output width
}

interface FigletOptions {
  font: string;
  horizontalLayout: "fitted";
  verticalLayout: "fitted";
}

interface FigletFunction {
  (
    text: string,
    options: FigletOptions,
    callback: (err: Error | null, data?: string) => void,
  ): void;
  fontsSync?: () => string[];
  textSync?: (text: string, options: FigletOptions) => string;
}

type FigletModule = FigletFunction & { default?: FigletFunction };

// Populated on first request; figlet's bundled font list never changes at runtime.
let cachedFonts: string[] | null = null;

interface BorderChars {
  tl: string;
  tr: string;
  bl: string;
  br: string;
  h: string;
  v: string;
}

const VALID_EFFECTS = new Set([
  "none",
  "rainbow",
  "fire",
  "ocean",
  "unicorn",
  "matrix",
  "sunrise",
  "cyberpunk",
  "vaporwave",
  "vampire",
  "ice",
  "gold",
  "candy",
]);

const VALID_BORDERS = new Set([
  "none",
  "single",
  "double",
  "block",
  "angles",
  "round",
]);

const MAX_BODY_BYTES = 16_384; // 16 KB
const MAX_TEXT_LENGTH = 200;
const RATE_LIMIT_MAX = 30;
const RATE_LIMIT_WINDOW_MS = 60_000;
const rateBuckets = new Map<string, { start: number; count: number }>();

function getClientIp(req: Request, ctx: FreshContext): string {
  const cfIp = req.headers.get("cf-connecting-ip")?.trim();
  if (cfIp) return cfIp;
  const xff = req.headers.get("x-forwarded-for") || "";
  const last = xff.split(",").pop()?.trim();
  if (last) return last;
  const addr = ctx.remoteAddr as { hostname?: string } | undefined;
  return addr?.hostname || "unknown";
}

function isAllowedOrigin(req: Request): boolean {
  const origin = (req.headers.get("origin") || "").replace(/\/$/, "");
  if (!origin) return false;
  if (origin === "https://asciifier.app") return true;
  const rawHost = (req.headers.get("x-forwarded-host") ||
    req.headers.get("host") ||
    "").split(",")[0].trim().toLowerCase();
  const hostNoPort = rawHost.replace(/:\d+$/, "");
  if (
    (hostNoPort === "localhost" || hostNoPort === "127.0.0.1") &&
    /^http:\/\/(?:localhost|127\.0\.0\.1)(?::\d+)?$/.test(origin)
  ) {
    return true;
  }
  return false;
}

function enforceRateLimit(req: Request, ctx: FreshContext): Response | null {
  const now = Date.now();
  const key = getClientIp(req, ctx);
  let entry = rateBuckets.get(key);
  if (!entry || now - entry.start > RATE_LIMIT_WINDOW_MS) {
    entry = { start: now, count: 0 };
  }
  entry.count += 1;
  rateBuckets.set(key, entry);

  if (rateBuckets.size > 5000) {
    for (const [k, v] of rateBuckets) {
      if (now - v.start > RATE_LIMIT_WINDOW_MS) rateBuckets.delete(k);
    }
  }

  if (entry.count > RATE_LIMIT_MAX) {
    const retryAfter = Math.max(
      1,
      Math.ceil((RATE_LIMIT_WINDOW_MS - (now - entry.start)) / 1000),
    );
    return new Response(
      JSON.stringify({
        success: false,
        error: "Rate limit exceeded. Try again shortly.",
      }),
      {
        status: 429,
        headers: {
          "Content-Type": "application/json",
          "Cache-Control": "no-store",
          "Retry-After": String(retryAfter),
        },
      },
    );
  }
  return null;
}

export const handler = async (
  req: Request,
  ctx: FreshContext,
): Promise<Response> => {
  // Only allow POST requests
  if (req.method !== "POST") {
    return new Response("Method not allowed", { status: 405 });
  }

  // Enforce same-origin
  if (!isAllowedOrigin(req)) {
    return jsonResponse({ success: false, error: "Forbidden origin" }, 403);
  }

  // Per-IP rate limit (30/min)
  const limited = enforceRateLimit(req, ctx);
  if (limited) return limited;

  // Pre-parse Content-Length cap (16 KB)
  const contentLengthHeader = req.headers.get("content-length");
  if (contentLengthHeader !== null) {
    const contentLength = Number(contentLengthHeader);
    if (!Number.isFinite(contentLength) || contentLength > MAX_BODY_BYTES) {
      return jsonResponse({ success: false, error: "Payload too large" }, 413);
    }
  }

  let parsedBody: AsciiArtRequest;
  try {
    const rawBody = await req.text();
    if (new TextEncoder().encode(rawBody).length > MAX_BODY_BYTES) {
      return jsonResponse({ success: false, error: "Payload too large" }, 413);
    }
    parsedBody = JSON.parse(rawBody) as AsciiArtRequest;
  } catch {
    return jsonResponse({ success: false, error: "Invalid JSON payload" }, 400);
  }

  try {
    const {
      text,
      font = "Doom",
      color = "#00FF41",
      borderStyle,
      effect = "none",
    } = parsedBody;
    const safeEffect = VALID_EFFECTS.has(effect) ? effect : "none";
    const safeBorderStyle = borderStyle && VALID_BORDERS.has(borderStyle)
      ? borderStyle
      : "none";
    const safeColor = sanitizeCssColor(color);

    // Validate input
    if (!text || typeof text !== "string") {
      return jsonResponse(
        { success: false, error: "Invalid text input" },
        400,
      );
    }

    if (text.length > MAX_TEXT_LENGTH) {
      return jsonResponse(
        {
          success: false,
          error: `Text must be ${MAX_TEXT_LENGTH} characters or fewer`,
        },
        400,
      );
    }

    // Limit text length for performance
    const limitedText = text.slice(0, 30); // Increased limit for better art

    // Use figlet with enhancements (pure JS, no Canvas dependencies)
    let result: string;

    try {
      const figletModule = await import("figlet") as unknown as FigletModule;
      const figlet = figletModule.default || figletModule;

      // Font list is static per process — scan it once, not per request
      // (fontsSync re-reads the whole bundled font directory each call).
      cachedFonts ??= figlet.fontsSync ? figlet.fontsSync() : [];
      const availableFonts = cachedFonts;

      // Validate and fallback font - check if requested font exists
      const safeFont = availableFonts.includes(font) ? font : "Standard";

      // Generate ASCII art with figlet
      result = figlet.textSync
        ? figlet.textSync(limitedText, {
          font: safeFont,
          horizontalLayout: "fitted",
          verticalLayout: "fitted",
        })
        : await new Promise((resolve, reject) => {
          figlet(limitedText, {
            font: safeFont,
            horizontalLayout: "fitted",
            verticalLayout: "fitted",
          }, (err, data) => {
            if (err) {
              console.error(`Font ${safeFont} failed, using fallback`);
              // Try with Standard font as ultimate fallback
              figlet(limitedText, {
                font: "Standard",
                horizontalLayout: "fitted",
                verticalLayout: "fitted",
              }, (err2, data2) => {
                if (err2) reject(err2);
                else resolve(data2 ?? "");
              });
            } else {
              resolve(data ?? "");
            }
          });
        });
    } catch (figletError) {
      console.error("Figlet error:", figletError);
      // Fallback to plain text with basic ASCII border
      result = `
 ${limitedText}
${"─".repeat(limitedText.length + 2)}`;
    }

    // Clean and normalize figlet output
    const rawLines = result.replace(/\r/g, "").split("\n");
    while (rawLines.length > 0 && rawLines[0].trim() === "") {
      rawLines.shift();
    }
    while (rawLines.length > 0 && rawLines[rawLines.length - 1].trim() === "") {
      rawLines.pop();
    }
    const cleanLines = rawLines.map((l) => l.trimEnd());
    const maxLength = Math.max(1, ...cleanLines.map((l) => l.length));
    const normalizedResult = cleanLines.map((l) => l.padEnd(maxLength, " "))
      .join("\n");

    // Apply border if requested - using manual implementation for reliability
    let borderedResult = normalizedResult;
    if (safeBorderStyle !== "none") {
      // Border characters based on style
      const borders: Record<string, BorderChars> = {
        "single": { tl: "┌", tr: "┐", bl: "└", br: "┘", h: "─", v: "│" },
        "double": { tl: "╔", tr: "╗", bl: "╚", br: "╝", h: "═", v: "║" },
        "block": { tl: "█", tr: "█", bl: "█", br: "█", h: "█", v: "█" },
        "angles": { tl: "┌", tr: "┐", bl: "└", br: "┘", h: "─", v: "│" },
        "round": { tl: "╭", tr: "╮", bl: "╰", br: "╯", h: "─", v: "│" },
      };

      const b = borders[safeBorderStyle] || borders["single"];
      const horizontalBorder = b.h.repeat(maxLength + 2);

      borderedResult = [
        b.tl + horizontalBorder + b.tr,
        ...cleanLines.map((line) =>
          b.v + " " + line.padEnd(maxLength, " ") + " " + b.v
        ),
        b.bl + horizontalBorder + b.br,
      ].join("\n");
    }

    // Apply color effects
    let htmlResult = borderedResult;
    if (safeEffect !== "none") {
      htmlResult = applyColorEffect(borderedResult, safeEffect);
    } else if (safeColor && safeColor !== "#00FF41") {
      // Apply solid color
      htmlResult = `<span style="color: ${safeColor};">${
        escapeHtml(borderedResult)
      }</span>`;
    }

    return jsonResponse({
      success: true,
      ascii: borderedResult,
      html: htmlResult,
      plain: result,
      effect: safeEffect,
      borderStyle: safeBorderStyle,
    });
  } catch (error) {
    console.error("ASCII Art API error:", error);
    return jsonResponse(
      { success: false, error: "Failed to generate ASCII art" },
      500,
    );
  }
};

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json",
    },
  });
}

function sanitizeCssColor(value?: string): string {
  if (!value) return "#00FF41";
  if (/^#[0-9a-fA-F]{3}([0-9a-fA-F]{3})?$/.test(value)) {
    return value;
  }
  if (/^[a-zA-Z]+$/.test(value)) {
    return value;
  }
  return "#00FF41";
}

// Apply color effects to ASCII art
function applyColorEffect(
  text: string,
  effect: string,
): string {
  const lines = text.split("\n");
  const colorizedLines: string[] = [];
  const widestLine = Math.max(1, ...lines.map((line) => line.length));

  for (let y = 0; y < lines.length; y++) {
    const line = lines[y];
    let colorizedLine = "";

    for (let x = 0; x < line.length; x++) {
      const char = line[x];

      if (char === " " || char === "") {
        colorizedLine += char;
      } else {
        const color = getEffectColor(effect, x, y, widestLine, lines.length);
        colorizedLine += `<span style="color: ${color};">${
          escapeHtml(char)
        }</span>`;
      }
    }
    colorizedLines.push(colorizedLine);
  }

  return colorizedLines.join("\n");
}

// Enhanced color effects
function getEffectColor(
  effect: string,
  x: number,
  y: number,
  lineWidth: number,
  totalLines: number,
): string {
  const safeLineWidth = Math.max(1, lineWidth);
  const safeTotalLines = Math.max(1, totalLines);

  switch (effect) {
    case "rainbow": {
      const rainbowHue = ((x * 18) + (y * 24)) % 360;
      return `hsl(${rainbowHue}, 90%, 60%)`;
    }

    case "matrix": {
      const matrixBright = 45 + Math.sin((x + y) * 0.8) * 18;
      return `hsl(132, 100%, ${matrixBright}%)`;
    }

    case "unicorn": {
      // Pastel rainbow - soft, magical
      const unicornHue = (x * 360 / safeLineWidth) % 360;
      return `hsl(${unicornHue}, 85%, 75%)`;
    }

    case "fire": {
      // Fire gradient - red to yellow
      const fireHue = 60 - (y * 60 / safeTotalLines);
      const fireSat = 100 - (y * 20 / safeTotalLines);
      return `hsl(${fireHue}, ${fireSat}%, 50%)`;
    }

    case "sunrise": {
      // Succulent sunrise - pink to orange to yellow gradient
      const sunriseProgress = y / safeTotalLines;
      const sunriseHue = 330 + (sunriseProgress * 60); // Pink (330) → Orange (30) → Yellow (60)
      const sunriseSat = 85 + (sunriseProgress * 15);
      const sunriseBright = 60 + (sunriseProgress * 20);
      return `hsl(${sunriseHue}, ${sunriseSat}%, ${sunriseBright}%)`;
    }

    case "cyberpunk": {
      // Bangkok cyberpunk - hot pink to cyan gradient
      const cyberpunkProgress = (x + y) / (safeLineWidth + safeTotalLines);
      const cyberpunkHue = 320 - (cyberpunkProgress * 140); // Pink (320) → Purple (280) → Cyan (180)
      return `hsl(${cyberpunkHue}, 100%, 65%)`;
    }

    case "vaporwave": {
      // Vaporwave - nostalgic 80s/90s aesthetic with pink, cyan, purple
      const vaporProgress = y / safeTotalLines;
      const vaporHue = 280 + (vaporProgress * 80); // Purple (280) → Pink (320) → Hot Pink (340)
      const vaporSat = 80 + Math.sin((x + y) * 0.3) * 15;
      const vaporBright = 65 + Math.sin(x * 0.4) * 10;
      return `hsl(${vaporHue}, ${vaporSat}%, ${vaporBright}%)`;
    }

    case "ocean": {
      // Ocean - calming blue/cyan gradient
      const oceanProgress = y / safeTotalLines;
      const oceanHue = 180 + (oceanProgress * 30); // Cyan (180) → Blue (210)
      const oceanSat = 70 + (oceanProgress * 20);
      const oceanBright = 50 + (oceanProgress * 20);
      return `hsl(${oceanHue}, ${oceanSat}%, ${oceanBright}%)`;
    }

    case "vampire": {
      // Deep blood red with subtle charcoal shading
      const progress = (x + y) / (safeLineWidth + safeTotalLines);
      const hue = 0;
      const sat = 90 + Math.sin(progress * 6) * 10;
      const bright = 20 + Math.sin(progress * 8) * 25;
      return `hsl(${hue}, ${sat}%, ${bright}%)`;
    }

    case "ice": {
      // Arctic ice cyan/blue gradient into bright frozen whites
      const progress = (x + y) / (safeLineWidth + safeTotalLines);
      const hue = 190 + Math.sin(progress * 4) * 20;
      const sat = 80 - progress * 40;
      const bright = 75 + progress * 20;
      return `hsl(${hue}, ${sat}%, ${bright}%)`;
    }

    case "gold": {
      // Shimmering metallic gold
      const progress = (x + y) / (safeLineWidth + safeTotalLines);
      const hue = 42 + Math.sin(progress * 5) * 5;
      const sat = 100;
      const bright = 45 + Math.sin(progress * 8) * 15;
      return `hsl(${hue}, ${sat}%, ${bright}%)`;
    }

    case "candy": {
      // Electric hot pink to bubblegum
      const progress = (x + y) / (safeLineWidth + safeTotalLines);
      const hue = 330 + Math.sin(progress * 6) * 15;
      const sat = 100;
      const bright = 55 + progress * 25;
      return `hsl(${hue}, ${sat}%, ${bright}%)`;
    }

    case "none":
    default:
      // Plain terminal green
      return "#00FF41";
  }
}
