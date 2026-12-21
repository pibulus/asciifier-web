// ===================================================================
// TUI FIT ART - Pixel-Exact Terminal Viewport Scaler + Gmail-Safe Copy
// ===================================================================
// Guarantees any ASCII / ANSI artwork (from a 350-col FIGlet phrase
// to a 79x28 BBS dragon) fits 100% cleanly inside the CRT glass with
// zero broken lines, zero browser min-font distortion, and native
// Cmd+C / Ctrl+C Gmail-safe monospace rich clipboard formatting.
// deno-lint-ignore-file react-no-danger -- HTML spans are escaped locally by ansi-engine.

import { type ComponentChildren } from "preact";
import { useEffect, useLayoutEffect, useRef, useState } from "preact/hooks";
import { type AnsiArtGrid, gridToGmailHtml } from "../utils/ansi-engine.ts";
import { htmlOrTextToGrid } from "../utils/exportUtils.ts";
import { sounds } from "../utils/sounds.ts";
import { showToast } from "./Toast.tsx";

interface TuiFitArtProps {
  plain?: string;
  html?: string;
  grid?: AnsiArtGrid | null;
  children?: ComponentChildren;
  /** Manual zoom percentage (100 = exact container fit) */
  zoom?: number;
  /** Fit both width and height (true for stage views; false for vertical list/wall cards) */
  fitHeight?: boolean;
  /** Cap upward scaling from baseFontPx */
  maxScale?: number;
  /** Crisp integer base monospace font size (px) before transform scaling */
  baseFontPx?: number;
  lineHeight?: number;
  /** Extra inline styles for the <pre> (color, glow, fx filter) */
  preStyle?: string;
  preClass?: string;
  /** Enable text selection and Gmail-safe native copy interception */
  selectable?: boolean;
  /** Reserved clearance inside container (px) */
  padTop?: number;
  padBottom?: number;
  padX?: number;
  /** Cache key for re-measuring (defaults to plain text) */
  measureKey?: string;
  /** Optional title for aria-label & rich copy */
  title?: string;
  className?: string;
}

export function TuiFitArt({
  plain = "",
  html,
  grid,
  children,
  zoom = 100,
  fitHeight = true,
  maxScale = 1.45,
  baseFontPx = 14,
  lineHeight = 1.15,
  preStyle = "",
  preClass = "",
  selectable = true,
  padTop = 16,
  padBottom = 10,
  padX = 16,
  measureKey,
  title,
  className = "",
}: TuiFitArtProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const preRef = useRef<HTMLPreElement>(null);

  const [containerBox, setContainerBox] = useState({ w: 0, h: 0 });
  const [naturalBox, setNaturalBox] = useState({ w: 0, h: 0 });

  const contentKey = measureKey ??
    `${grid?.width ?? 0}x${grid?.height ?? 0}:${plain.length}:${
      plain.slice(0, 64)
    }`;

  // Observe available CRT viewport dimensions before first paint to prevent pop-in
  useLayoutEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const update = () => {
      setContainerBox({
        w: Math.max(80, el.clientWidth - padX * 2),
        h: Math.max(60, el.clientHeight - padTop - padBottom),
      });
    };
    update();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [padTop, padBottom, padX]);

  // Measure untransformed <pre> natural box before paint + once webfonts finish loading
  const measureNatural = () => {
    const pre = preRef.current;
    if (!pre) return;
    const w = pre.offsetWidth;
    const h = pre.offsetHeight;
    if (w > 0 && h > 0) {
      setNaturalBox((prev) => prev.w === w && prev.h === h ? prev : { w, h });
    }
  };

  useLayoutEffect(() => {
    measureNatural();
  }, [contentKey, baseFontPx, lineHeight]);

  useEffect(() => {
    const fonts =
      (document as unknown as { fonts?: { ready: Promise<unknown> } })
        .fonts;
    if (!fonts?.ready) return;
    let alive = true;
    fonts.ready.then(() => {
      if (alive) measureNatural();
    });
    return () => {
      alive = false;
    };
  }, []);

  // Compute pixel-exact fit scale (never overflows, never distorts glyph aspect ratio)
  const estCols = grid?.width ||
    Math.max(1, ...plain.split("\n").map((l) => l.length));
  const estRows = grid?.height || Math.max(1, plain.split("\n").length);
  const natW = naturalBox.w > 0 ? naturalBox.w : estCols * baseFontPx * 0.605;
  const natH = naturalBox.h > 0
    ? naturalBox.h
    : estRows * baseFontPx * lineHeight;

  let fitScale = 1;
  if (containerBox.w > 0 && natW > 0 && natH > 0) {
    const byW = containerBox.w / natW;
    const byH = fitHeight && containerBox.h > 0
      ? containerBox.h / natH
      : Infinity;
    fitScale = Math.max(0.08, Math.min(maxScale, byW, byH));
  }

  const finalScale = fitScale * (zoom / 100);
  const scaledW = Math.ceil(natW * finalScale);
  const scaledH = Math.ceil(natH * finalScale);

  // Intercept manual highlight + Cmd+C so drag-selected ASCII pastes cleanly into Gmail!
  const handleNativeCopy = (e: ClipboardEvent) => {
    if (!selectable) return;
    const sel = globalThis.getSelection?.()?.toString();
    if (!sel || !e.clipboardData) return;

    e.preventDefault();
    const cleanSel = sel.replace(/\r/g, "");
    const targetPlain = grid?.plain ?? plain;
    const isFull = Boolean(
      grid &&
        targetPlain.trim().length > 0 &&
        cleanSel.trim().length >= targetPlain.trim().length * 0.88,
    );
    const copyGrid = isFull && grid ? grid : htmlOrTextToGrid(cleanSel);
    const richHtml = gridToGmailHtml(copyGrid, {
      mode: "dark",
      title: title || "ASCIIFIER Art",
    });

    e.clipboardData.setData("text/plain", cleanSel);
    e.clipboardData.setData("text/html", richHtml);
    sounds.copy();
    showToast("Copied (monospace-safe for Gmail & apps)", "success");
  };

  return (
    <div
      ref={containerRef}
      class={`w-full ${
        fitHeight ? "h-full overflow-auto custom-scrollbar" : "overflow-hidden"
      } flex ${className}`}
      style={`padding: ${padTop}px ${padX}px ${padBottom}px ${padX}px;`}
    >
      <div
        class="relative shrink-0"
        style={`width: ${scaledW}px; height: ${scaledH}px; margin: ${
          fitHeight ? "auto" : "0 auto"
        };`}
      >
        {children
          ? (
            <pre
              ref={preRef}
              onCopy={handleNativeCopy}
              class={`ascii-display font-mono font-bold ${
                selectable ? "select-text" : "select-none"
              } ${preClass}`}
              style={`position: absolute; top: 0; left: 0; margin: 0; width: max-content; font-size: ${baseFontPx}px; line-height: ${lineHeight}; transform: scale(${finalScale}); transform-origin: top left; ${preStyle}`}
            >
              {children}
            </pre>
          )
          : html
          ? (
            <pre
              ref={preRef}
              onCopy={handleNativeCopy}
              class={`ascii-display font-mono font-bold ${
                selectable ? "select-text" : "select-none"
              } ${preClass}`}
              style={`position: absolute; top: 0; left: 0; margin: 0; width: max-content; font-size: ${baseFontPx}px; line-height: ${lineHeight}; transform: scale(${finalScale}); transform-origin: top left; ${preStyle}`}
              dangerouslySetInnerHTML={{ __html: html }}
            />
          )
          : (
            <pre
              ref={preRef}
              onCopy={handleNativeCopy}
              class={`ascii-display font-mono font-bold ${
                selectable ? "select-text" : "select-none"
              } ${preClass}`}
              style={`position: absolute; top: 0; left: 0; margin: 0; width: max-content; font-size: ${baseFontPx}px; line-height: ${lineHeight}; transform: scale(${finalScale}); transform-origin: top left; ${preStyle}`}
            >
              {plain}
            </pre>
          )}
      </div>
    </div>
  );
}
