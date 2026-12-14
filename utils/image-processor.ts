import { type CharacterStyle, getCharacters } from "./character-sets.ts";
import { escapeHtml } from "./html.ts";
import {
  type AnsiArtGrid,
  type AnsiCell,
  PALETTE_MAP,
  type PaletteId,
  rgbToHex,
  sampleGradient,
} from "./ansi-engine.ts";

export type ImageColorMode =
  | "none"
  | "color"
  | "rainbow"
  | "asciifier"
  | "softstack-neon"
  | "sunset"
  | "cyber"
  | "amber"
  | "toxic"
  | "vapor";

export interface ProcessOptions {
  width?: number;
  height?: number;
  style?: CharacterStyle;
  useColor?: boolean;
  invert?: boolean;
  enhance?: boolean;
  rainbow?: boolean;
  mirror?: boolean;
  colorMode?: ImageColorMode;
}

export type DemoSampleId =
  | "sunset-peak"
  | "cyber-orb"
  | "retro-cat"
  | "crt-wave";

export const DEMO_SAMPLES: { id: DemoSampleId; label: string; hint: string }[] =
  [
    { id: "sunset-peak", label: "SUNSET", hint: "synthwave horizon" },
    { id: "cyber-orb", label: "TORUS", hint: "shaded neon sphere" },
    { id: "retro-cat", label: "NEWT", hint: "studio familiar" },
    { id: "crt-wave", label: "PLASMA", hint: "interference wave" },
  ];

export class ImageProcessor {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;

  constructor() {
    if (typeof document !== "undefined") {
      this.canvas = document.createElement("canvas");
      this.ctx = this.canvas.getContext("2d", { willReadFrequently: true })!;
    } else {
      // Server-side fallback
      this.canvas = {} as HTMLCanvasElement;
      this.ctx = {} as CanvasRenderingContext2D;
    }
  }

  loadImage(file: File): Promise<HTMLImageElement> {
    return new Promise((resolve, reject) => {
      const img = new Image();
      const url = URL.createObjectURL(file);

      img.onload = () => {
        URL.revokeObjectURL(url);
        resolve(img);
      };

      img.onerror = () => {
        URL.revokeObjectURL(url);
        reject(new Error("Failed to load image"));
      };

      img.src = url;
    });
  }

  calculateOptimalSize(
    originalWidth: number,
    originalHeight: number,
    targetWidth?: number,
    maxHeight?: number,
  ): { width: number; height: number } {
    // Default to 80 chars wide if not specified
    targetWidth = targetWidth || 80;

    // Account for character aspect ratio (characters are ~2:1 height:width)
    const safeWidth = originalWidth > 0 ? originalWidth : 640;
    const safeHeight = originalHeight > 0 ? originalHeight : 480;
    const aspectRatio = safeWidth / safeHeight;
    let newHeight = Math.floor((targetWidth / aspectRatio) * 0.5);

    // Clamp to max height only if specified, otherwise use a safe large threshold
    if (maxHeight !== undefined) {
      newHeight = Math.max(1, Math.min(newHeight, maxHeight));
      if (newHeight === maxHeight) {
        targetWidth = Math.floor(newHeight * aspectRatio * 2);
      }
    } else {
      const defaultMaxHeight = 400; // Let width slider values up to 200 display fully!
      newHeight = Math.max(1, Math.min(newHeight, defaultMaxHeight));
      if (newHeight === defaultMaxHeight) {
        targetWidth = Math.floor(newHeight * aspectRatio * 2);
      }
    }

    return { width: Math.max(1, targetWidth), height: newHeight };
  }

  enhanceImage(imageData: ImageData): ImageData {
    const data = imageData.data;

    // Apply contrast enhancement
    const factor = 1.3; // Contrast factor
    for (let i = 0; i < data.length; i += 4) {
      data[i] = Math.min(255, Math.max(0, factor * (data[i] - 128) + 128));
      data[i + 1] = Math.min(
        255,
        Math.max(0, factor * (data[i + 1] - 128) + 128),
      );
      data[i + 2] = Math.min(
        255,
        Math.max(0, factor * (data[i + 2] - 128) + 128),
      );
    }

    return imageData;
  }

  private resolveColorMode(options: ProcessOptions): ImageColorMode {
    if (options.colorMode) return options.colorMode;
    if (options.rainbow) return "rainbow";
    if (options.useColor) return "color";
    return "none";
  }

  /**
   * Process an HTMLImageElement, HTMLVideoElement, or HTMLCanvasElement
   * into a structured AnsiArtGrid for fast rendering & lossless 6-format exports.
   */
  processToGrid(
    img: HTMLImageElement | HTMLVideoElement | HTMLCanvasElement,
    options: ProcessOptions = {},
  ): AnsiArtGrid {
    const originalWidth = img instanceof HTMLVideoElement
      ? img.videoWidth
      : img.width;
    const originalHeight = img instanceof HTMLVideoElement
      ? img.videoHeight
      : img.height;

    const { width: targetWidth, height: targetHeight } = this
      .calculateOptimalSize(
        originalWidth,
        originalHeight,
        options.width,
        options.height,
      );

    this.canvas.width = targetWidth;
    this.canvas.height = targetHeight;

    this.ctx.save();
    if (options.mirror) {
      this.ctx.translate(targetWidth, 0);
      this.ctx.scale(-1, 1);
    }
    this.ctx.drawImage(img, 0, 0, targetWidth, targetHeight);
    this.ctx.restore();

    let imageData = this.ctx.getImageData(0, 0, targetWidth, targetHeight);
    if (options.enhance) {
      imageData = this.enhanceImage(imageData);
    }

    const chars = Array.from(getCharacters(options.style || "classic"));
    const mode = this.resolveColorMode(options);
    const paletteStops =
      mode !== "none" && mode !== "color" && mode !== "rainbow"
        ? PALETTE_MAP[mode as PaletteId]?.stops
        : undefined;

    const cells: AnsiCell[][] = [];
    const plainLines: string[] = [];

    for (let y = 0; y < targetHeight; y++) {
      const row: AnsiCell[] = [];
      let lineStr = "";
      const yNorm = targetHeight > 1 ? y / (targetHeight - 1) : 0;

      for (let x = 0; x < targetWidth; x++) {
        const idx = (y * targetWidth + x) * 4;
        const r = imageData.data[idx];
        const g = imageData.data[idx + 1];
        const b = imageData.data[idx + 2];

        let brightness = Math.floor(0.299 * r + 0.587 * g + 0.114 * b);
        if (options.invert) {
          brightness = 255 - brightness;
        }

        const charIndex = Math.floor(
          (brightness * (chars.length - 1)) / 255,
        );
        const ch = chars[charIndex] ?? " ";
        lineStr += ch;

        if (ch === " ") {
          row.push({ char: " " });
          continue;
        }

        if (mode === "color") {
          row.push({ char: ch, fg: rgbToHex({ r, g, b }) });
        } else if (mode === "rainbow") {
          const hue = ((x + y * 2) * 360) / (targetWidth + targetHeight * 2);
          row.push({ char: ch, fg: hslToHex(hue % 360, 82, 62) });
        } else if (paletteStops) {
          const xNorm = targetWidth > 1 ? x / (targetWidth - 1) : 0;
          const lumNorm = brightness / 255;
          const t = Math.max(
            0,
            Math.min(1, yNorm * 0.55 + xNorm * 0.2 + (1 - lumNorm) * 0.25),
          );
          row.push({ char: ch, fg: sampleGradient(paletteStops, t) });
        } else {
          row.push({ char: ch });
        }
      }

      cells.push(row);
      plainLines.push(lineStr);
    }

    return {
      cells,
      plain: plainLines.join("\n"),
      width: targetWidth,
      height: targetHeight,
      hasNativeColor: mode !== "none",
    };
  }

  processImage(
    img: HTMLImageElement | HTMLVideoElement | HTMLCanvasElement,
    options: ProcessOptions = {},
  ): string[][] {
    const grid = this.processToGrid(img, options);
    const useColor = this.resolveColorMode(options) !== "none";
    return grid.cells.map((row) =>
      row.map((cell) => {
        if (useColor && cell.fg && cell.char !== " ") {
          return `<span style="color: ${cell.fg}">${
            escapeHtml(cell.char)
          }</span>`;
        }
        return cell.char;
      })
    );
  }

  // Convert ASCII array to display string
  formatAscii(ascii: string[][], useColor: boolean = false): string {
    if (useColor) {
      return ascii.map((row) => row.join("")).join("\n");
    }
    return ascii
      .map((row) => row.map((cell) => cell.replace(/<[^>]*>/g, "")).join(""))
      .join("\n");
  }
}

/**
 * Generates a procedural animated ASCII plasma/wave frame for the Scrying Mirror
 * Synth Signal mode (available anytime or when a device has no webcam attached).
 */
export function renderSynthScryGrid(
  cols: number,
  rows: number,
  timeSec: number,
  style: CharacterStyle = "blocks",
  colorMode: ImageColorMode = "asciifier",
  invert = false,
): AnsiArtGrid {
  const safeCols = Math.max(16, Math.min(180, Math.round(cols)));
  const safeRows = Math.max(10, Math.min(90, Math.round(rows)));
  const chars = Array.from(getCharacters(style));
  const paletteStops = colorMode !== "none" && colorMode !== "color" &&
      colorMode !== "rainbow"
    ? PALETTE_MAP[colorMode as PaletteId]?.stops
    : undefined;

  const cells: AnsiCell[][] = [];
  const plainLines: string[] = [];

  for (let y = 0; y < safeRows; y++) {
    const row: AnsiCell[] = [];
    let line = "";
    const ny = (y / safeRows) * 2 - 1;

    for (let x = 0; x < safeCols; x++) {
      const nx = ((x / safeCols) * 2 - 1) * 1.45;
      const dist = Math.sqrt(nx * nx + ny * ny);
      const waveA = Math.sin(nx * 3.1 + timeSec * 1.5);
      const waveB = Math.cos(ny * 3.6 - timeSec * 1.2);
      const ripple = Math.sin(dist * 6.5 - timeSec * 2.6);
      const swirl = Math.sin((nx * ny) * 4.0 + timeSec * 0.9);
      let lum = (waveA + waveB + ripple * 1.3 + swirl * 0.6) / 3.9;
      lum = Math.max(0, Math.min(1, lum * 0.5 + 0.5));
      if (invert) lum = 1 - lum;

      const idx = Math.floor(lum * (chars.length - 1));
      const ch = chars[idx] ?? " ";
      line += ch;

      if (ch === " ") {
        row.push({ char: " " });
      } else if (colorMode === "rainbow") {
        const hue = ((x * 3 + y * 6 + timeSec * 48) % 360 + 360) % 360;
        row.push({ char: ch, fg: hslToHex(hue, 84, 64) });
      } else if (colorMode === "color") {
        const hue = ((lum * 220 + timeSec * 36 + 290) % 360 + 360) % 360;
        row.push({ char: ch, fg: hslToHex(hue, 86, 65) });
      } else if (paletteStops) {
        const t = Math.max(
          0,
          Math.min(1, (y / safeRows) * 0.6 + (1 - lum) * 0.4),
        );
        row.push({ char: ch, fg: sampleGradient(paletteStops, t) });
      } else {
        row.push({ char: ch });
      }
    }

    cells.push(row);
    plainLines.push(line);
  }

  return {
    cells,
    plain: plainLines.join("\n"),
    width: safeCols,
    height: safeRows,
    hasNativeColor: colorMode !== "none",
  };
}

/**
 * Generates an offscreen synthetic raster canvas for instant one-click
 * Image→ASCII demos without needing an external file upload.
 */
export function buildDemoSampleCanvas(
  sampleId: DemoSampleId,
): HTMLCanvasElement | null {
  if (typeof document === "undefined") return null;
  const canvas = document.createElement("canvas");
  canvas.width = 480;
  canvas.height = 300;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  const w = canvas.width;
  const h = canvas.height;

  if (sampleId === "sunset-peak") {
    const sky = ctx.createLinearGradient(0, 0, 0, h * 0.65);
    sky.addColorStop(0, "#190B2E");
    sky.addColorStop(0.55, "#A92B7A");
    sky.addColorStop(1, "#FFB482");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // Striped synthwave sun
    const sunGrad = ctx.createLinearGradient(0, 45, 0, 185);
    sunGrad.addColorStop(0, "#FFF2A6");
    sunGrad.addColorStop(0.5, "#FFB482");
    sunGrad.addColorStop(1, "#FF4FA3");
    ctx.fillStyle = sunGrad;
    ctx.beginPath();
    ctx.arc(w / 2, 128, 72, 0, Math.PI * 2);
    ctx.fill();

    // Horizon stripes cutting the sun
    ctx.fillStyle = "#190B2E";
    for (let y = 132; y < 198; y += 12) {
      ctx.fillRect(w / 2 - 80, y, 160, 4);
    }

    // Mountain silhouettes
    ctx.fillStyle = "#12091E";
    ctx.beginPath();
    ctx.moveTo(0, h);
    ctx.lineTo(0, 210);
    ctx.lineTo(95, 130);
    ctx.lineTo(175, 195);
    ctx.lineTo(275, 120);
    ctx.lineTo(360, 192);
    ctx.lineTo(430, 142);
    ctx.lineTo(w, 198);
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();

    // Neon horizon grid
    ctx.strokeStyle = "#6EE7F9";
    ctx.lineWidth = 2;
    for (let gy = 205; gy <= h; gy += 18) {
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.lineTo(w, gy);
      ctx.stroke();
    }
    for (let gx = -120; gx <= w + 120; gx += 48) {
      ctx.beginPath();
      ctx.moveTo(w / 2 + (gx - w / 2) * 0.25, 200);
      ctx.lineTo(gx, h);
      ctx.stroke();
    }
  } else if (sampleId === "cyber-orb") {
    ctx.fillStyle = "#0A0B14";
    ctx.fillRect(0, 0, w, h);

    const orb = ctx.createRadialGradient(
      w * 0.42,
      h * 0.36,
      14,
      w * 0.5,
      h * 0.5,
      122,
    );
    orb.addColorStop(0, "#FFFFFF");
    orb.addColorStop(0.28, "#FFB482");
    orb.addColorStop(0.62, "#FF5C9E");
    orb.addColorStop(0.88, "#6D3BB8");
    orb.addColorStop(1, "#0A0B14");
    ctx.fillStyle = orb;
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, 118, 0, Math.PI * 2);
    ctx.fill();

    // Orbit ring
    ctx.strokeStyle = "#6EE7F9";
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.ellipse(w / 2, h / 2, 180, 44, -0.22, 0, Math.PI * 2);
    ctx.stroke();
  } else if (sampleId === "retro-cat") {
    const bg = ctx.createRadialGradient(w / 2, h / 2, 20, w / 2, h / 2, 240);
    bg.addColorStop(0, "#2E1C3F");
    bg.addColorStop(1, "#0B0A12");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Tortoiseshell cat silhouette + bright eyes (for Newt!)
    ctx.fillStyle = "#FF9E7A";
    ctx.beginPath();
    ctx.arc(w / 2, h * 0.56, 86, 0, Math.PI * 2);
    ctx.fill();
    // Ears
    ctx.beginPath();
    ctx.moveTo(w / 2 - 74, h * 0.44);
    ctx.lineTo(w / 2 - 58, h * 0.14);
    ctx.lineTo(w / 2 - 14, h * 0.32);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(w / 2 + 74, h * 0.44);
    ctx.lineTo(w / 2 + 58, h * 0.14);
    ctx.lineTo(w / 2 + 14, h * 0.32);
    ctx.closePath();
    ctx.fill();
    // Inner ears
    ctx.fillStyle = "#FF5C9E";
    ctx.beginPath();
    ctx.moveTo(w / 2 - 60, h * 0.39);
    ctx.lineTo(w / 2 - 52, h * 0.21);
    ctx.lineTo(w / 2 - 26, h * 0.33);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(w / 2 + 60, h * 0.39);
    ctx.lineTo(w / 2 + 52, h * 0.21);
    ctx.lineTo(w / 2 + 26, h * 0.33);
    ctx.closePath();
    ctx.fill();
    // Eyes wide open!
    ctx.fillStyle = "#16111D";
    ctx.beginPath();
    ctx.ellipse(w / 2 - 32, h * 0.52, 16, 20, 0, 0, Math.PI * 2);
    ctx.ellipse(w / 2 + 32, h * 0.52, 16, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#FFF7EE";
    ctx.beginPath();
    ctx.arc(w / 2 - 36, h * 0.48, 6, 0, Math.PI * 2);
    ctx.arc(w / 2 + 28, h * 0.48, 6, 0, Math.PI * 2);
    ctx.fill();
    // Nose + whiskers
    ctx.fillStyle = "#16111D";
    ctx.beginPath();
    ctx.moveTo(w / 2 - 10, h * 0.62);
    ctx.lineTo(w / 2 + 10, h * 0.62);
    ctx.lineTo(w / 2, h * 0.7);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#FFF7EE";
    ctx.lineWidth = 4;
    for (const dy of [-8, 4, 16]) {
      ctx.beginPath();
      ctx.moveTo(w / 2 - 58, h * 0.64 + dy);
      ctx.lineTo(w / 2 - 135, h * 0.6 + dy * 1.4);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(w / 2 + 58, h * 0.64 + dy);
      ctx.lineTo(w / 2 + 135, h * 0.6 + dy * 1.4);
      ctx.stroke();
    }
  } else {
    // Interference plasma wave
    const imgData = ctx.createImageData(w, h);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const v = Math.sin(x * 0.045) + Math.cos(y * 0.05) +
          Math.sin((x + y) * 0.03) +
          Math.cos(Math.hypot(x - w / 2, y - h / 2) * 0.055);
        const norm = (v + 4) / 8;
        const idx = (y * w + x) * 4;
        imgData.data[idx] = Math.round(80 + norm * 175);
        imgData.data[idx + 1] = Math.round(40 + Math.sin(norm * Math.PI) * 170);
        imgData.data[idx + 2] = Math.round(220 - norm * 110);
        imgData.data[idx + 3] = 255;
      }
    }
    ctx.putImageData(imgData, 0, 0);
  }

  return canvas;
}

function hslToHex(h: number, s: number, l: number): string {
  const sn = s / 100;
  const ln = l / 100;
  const c = (1 - Math.abs(2 * ln - 1)) * sn;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = ln - c / 2;
  let r = 0;
  let g = 0;
  let b = 0;
  if (h < 60) [r, g, b] = [c, x, 0];
  else if (h < 120) [r, g, b] = [x, c, 0];
  else if (h < 180) [r, g, b] = [0, c, x];
  else if (h < 240) [r, g, b] = [0, x, c];
  else if (h < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];
  return rgbToHex({
    r: (r + m) * 255,
    g: (g + m) * 255,
    b: (b + m) * 255,
  });
}
