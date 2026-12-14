// ===================================================================
// MUSEUM GALLERY VIEW - In-Panel BBS Split-Pane ASCII Archive
// ===================================================================
// Classic Charm/BBS split view inside the CRT terminal:
// Left collapsible index list (↑/↓ or click) + Right glowing display
// + ANSI palette recolor + attribution + asciiart.eu source links.
// deno-lint-ignore-file react-no-danger -- HTML spans are escaped locally by ansi-engine.

import { useEffect, useMemo, useRef, useState } from "preact/hooks";
import { sounds } from "../utils/sounds.ts";
import { analytics } from "../utils/analytics.ts";
import { ASCII_MUSEUM_CATEGORIES } from "../utils/constants.ts";
import {
  type AsciiArt,
  asciiCollection,
  searchAsciiCollection,
} from "../utils/ascii-collection.ts";
import {
  ANSI_PALETTES,
  colorizeTextToGrid,
  gridToHtml,
  type PaletteId,
} from "../utils/ansi-engine.ts";
import { downloadPNG, downloadText } from "../utils/exportUtils.ts";
import { CopyMenu } from "./CopyMenu.tsx";
import { TuiButton } from "./TuiPrimitives.tsx";

interface MuseumGalleryViewProps {
  blocked?: boolean;
  onTelemetry?: (text: string) => void;
}

export function MuseumGalleryView(
  { blocked = false, onTelemetry }: MuseumGalleryViewProps,
) {
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedPalette, setSelectedPalette] = useState<PaletteId>(
    "asciifier",
  );
  const [currentId, setCurrentId] = useState<string>(
    asciiCollection[0]?.id ?? "",
  );
  const [showIndex, setShowIndex] = useState(true);
  const [zoom, setZoom] = useState(100);
  const stageRef = useRef<HTMLDivElement>(null);
  const [stageBox, setStageBox] = useState({ w: 720, h: 420 });

  useEffect(() => {
    const el = stageRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const update = () => {
      setStageBox({
        w: Math.max(220, el.clientWidth - 28),
        h: Math.max(180, el.clientHeight - 28),
      });
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [showIndex]);

  useEffect(() => {
    analytics.init();
  }, []);

  const filteredArt = useMemo(
    () => searchAsciiCollection(selectedCategory, searchQuery),
    [selectedCategory, searchQuery],
  );

  useEffect(() => {
    if (filteredArt.length === 0) return;
    if (!filteredArt.some((item) => item.id === currentId)) {
      setCurrentId(filteredArt[0].id);
    }
  }, [filteredArt, currentId]);

  const currentIndex = useMemo(() => {
    const idx = filteredArt.findIndex((item) => item.id === currentId);
    return idx >= 0 ? idx : 0;
  }, [filteredArt, currentId]);

  const currentItem: AsciiArt | null = filteredArt[currentIndex] ?? null;

  const renderedGrid = useMemo(() => {
    if (!currentItem) return null;
    return colorizeTextToGrid(currentItem.art, selectedPalette, "none");
  }, [currentItem, selectedPalette]);

  const renderedHtml = useMemo(
    () => (renderedGrid ? gridToHtml(renderedGrid) : ""),
    [renderedGrid],
  );

  const activeCategoryMeta =
    ASCII_MUSEUM_CATEGORIES.find((c) => c.value === selectedCategory) ??
      ASCII_MUSEUM_CATEGORIES[0];

  const handleStep = (delta: number) => {
    if (filteredArt.length <= 1) return;
    const nextIdx = (currentIndex + delta + filteredArt.length) %
      filteredArt.length;
    setCurrentId(filteredArt[nextIdx].id);
  };

  const handleShuffle = () => {
    sounds.click();
    if (filteredArt.length <= 1) return;
    const candidates = filteredArt.filter((item) => item.id !== currentId);
    const next = candidates[Math.floor(Math.random() * candidates.length)] ??
      filteredArt[0];
    setCurrentId(next.id);
    analytics.trackRandomAscii(selectedCategory);
    sounds.success();
  };

  useEffect(() => {
    if (currentItem) {
      onTelemetry?.(
        `${currentItem.title} (${currentIndex + 1}/${filteredArt.length})`,
      );
    } else {
      onTelemetry?.("0 MATCHES");
    }
  }, [currentItem?.id, currentIndex, filteredArt.length]);

  // Keyboard stepping inside Museum mode
  useEffect(() => {
    if (blocked) return;
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" || target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      if (e.key === "ArrowDown" || e.key === "ArrowRight" || e.key === "j") {
        e.preventDefault();
        sounds.keyTick();
        handleStep(1);
      } else if (
        e.key === "ArrowUp" || e.key === "ArrowLeft" || e.key === "k"
      ) {
        e.preventDefault();
        sounds.keyTick();
        handleStep(-1);
      } else if (e.key.toLowerCase() === "r") {
        e.preventDefault();
        handleShuffle();
      } else if (e.key.toLowerCase() === "l") {
        e.preventDefault();
        sounds.toggle();
        setShowIndex((v) => !v);
      }
    };

    globalThis.addEventListener("keydown", onKey);
    return () => globalThis.removeEventListener("keydown", onKey);
  }, [blocked, filteredArt, currentIndex, currentId, selectedCategory]);

  const safeFilename = (currentItem?.title ?? "ascii-art")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

  return (
    <div class="flex-1 min-h-0 flex flex-col">
      {/* Top Category & Filter Strip */}
      <div
        class="shrink-0 border-b px-3 sm:px-4 py-2 flex flex-wrap items-center justify-between gap-2"
        style="border-color: var(--crt-border-subtle); background: rgba(255, 255, 255, 0.02);"
      >
        <div class="flex flex-wrap items-center gap-1">
          {ASCII_MUSEUM_CATEGORIES.map((cat) => (
            <TuiButton
              key={cat.value}
              size="xs"
              active={selectedCategory === cat.value}
              onClick={() => setSelectedCategory(cat.value)}
            >
              {cat.name}
            </TuiButton>
          ))}
        </div>

        <div class="flex items-center gap-1.5">
          <input
            type="search"
            value={searchQuery}
            maxLength={40}
            onInput={(e) =>
              setSearchQuery((e.target as HTMLInputElement).value)}
            placeholder="filter archive..."
            aria-label="Filter curated gallery"
            class="px-2.5 py-1 rounded-md border bg-black/45 font-mono text-xs w-32 sm:w-44 focus:outline-none"
            style="border-color: var(--crt-border-subtle); color: var(--crt-ink);"
          />
          <TuiButton
            size="xs"
            tone="secondary"
            hotkey="R"
            disabled={filteredArt.length <= 1}
            onClick={handleShuffle}
          >
            SHUFFLE
          </TuiButton>
          <TuiButton
            size="xs"
            active={showIndex}
            hotkey="L"
            onClick={() => setShowIndex((v) => !v)}
            title="Toggle BBS file index sidebar (L)"
          >
            INDEX
          </TuiButton>
        </div>
      </div>

      {/* Split Pane: BBS Index Sidebar + Main CRT Art Viewport */}
      <div class="flex-1 min-h-0 flex flex-col md:flex-row overflow-hidden">
        {/* Left Index List */}
        {showIndex && (
          <aside
            class="shrink-0 md:w-60 lg:w-64 max-h-36 md:max-h-none border-b md:border-b-0 md:border-r overflow-y-auto custom-scrollbar p-2 space-y-0.5"
            style="border-color: var(--crt-border-subtle); background: rgba(255, 255, 255, 0.015);"
            aria-label="ASCII Museum piece index"
          >
            <div
              class="px-2 py-1 font-mono text-[10px] font-black tracking-widest uppercase flex items-center justify-between opacity-65"
              style="color: var(--crt-secondary);"
            >
              <span>ARCHIVE ({filteredArt.length})</span>
              <span>↑/↓</span>
            </div>
            {filteredArt.map((item, idx) => {
              const isSel = item.id === currentItem?.id;
              return (
                <button
                  type="button"
                  key={item.id}
                  onClick={() => {
                    sounds.click();
                    setCurrentId(item.id);
                  }}
                  onMouseEnter={() => sounds.hover()}
                  class="w-full text-left px-2 py-1.5 rounded-md font-mono text-xs flex items-center justify-between gap-2 transition-colors"
                  style={isSel
                    ? "background: var(--crt-accent); color: #0A0B0F;"
                    : "background: transparent; color: var(--crt-ink);"}
                >
                  <span class="truncate font-bold">
                    <span class="inline-block w-3" aria-hidden="true">
                      {isSel ? "▸" : " "}
                    </span>
                    {item.title}
                  </span>
                  <span
                    class={`text-[9px] shrink-0 ${
                      isSel ? "opacity-80" : "opacity-45"
                    }`}
                  >
                    #{idx + 1}
                  </span>
                </button>
              );
            })}
          </aside>
        )}

        {/* Right CRT Art Display */}
        <div
          ref={stageRef}
          class="flex-1 min-h-0 relative overflow-auto custom-scrollbar flex p-3 sm:p-5"
        >
          <div class="absolute top-2.5 right-3 z-10 flex items-center gap-1">
            <TuiButton
              size="xs"
              onClick={() => setZoom((z) => Math.max(50, z - 15))}
              title="Zoom out"
            >
              A-
            </TuiButton>
            <span
              class="font-mono text-[10px] font-bold px-1 opacity-70 tabular-nums"
              style="color: var(--crt-ink-muted);"
            >
              {zoom}%
            </span>
            <TuiButton
              size="xs"
              onClick={() => setZoom((z) => Math.min(200, z + 15))}
              title="Zoom in"
            >
              A+
            </TuiButton>
          </div>

          {currentItem && renderedGrid
            ? (
              <pre
                class="m-auto ascii-display font-mono font-bold select-text pt-4 pb-1"
                style={`font-size: ${
                  Math.max(
                    4.5,
                    Math.min(
                      20,
                      Math.min(
                        14.5,
                        stageBox.w / Math.max(12, renderedGrid.width * 0.62),
                        stageBox.h / Math.max(8, renderedGrid.height * 1.15),
                      ) * (zoom / 100),
                    ),
                  )
                }px; line-height: 1.14; color: var(--crt-ink); text-shadow: 0 0 8px var(--crt-accent-soft);`}
                dangerouslySetInnerHTML={{ __html: renderedHtml }}
              />
            )
            : (
              <div class="m-auto text-center font-mono text-xs space-y-3">
                <p style="color: var(--crt-ink-muted);">
                  No museum pieces match "{searchQuery}".
                </p>
                <TuiButton
                  size="xs"
                  tone="secondary"
                  onClick={() => {
                    setSearchQuery("");
                    setSelectedCategory("all");
                  }}
                >
                  RESET FILTER
                </TuiButton>
              </div>
            )}
        </div>
      </div>

      {/* Bottom Palette + Attribution + Step + Export Bar */}
      <div
        class="shrink-0 border-t px-2.5 sm:px-4 py-2 space-y-1.5"
        style="border-color: var(--crt-border-subtle); background: rgba(12, 12, 18, 0.92);"
      >
        {/* Palette Chips */}
        <div class="flex flex-wrap items-center gap-1">
          {ANSI_PALETTES.map((pal) => {
            const active = selectedPalette === pal.id;
            return (
              <button
                type="button"
                key={pal.id}
                onClick={() => {
                  sounds.click();
                  setSelectedPalette(pal.id);
                }}
                onMouseEnter={() => sounds.hover()}
                class="px-2 py-0.5 rounded border font-mono text-[10px] font-black flex items-center gap-1 transition-all active:scale-95"
                style={active
                  ? "background: var(--crt-ink); color: #0A0B0F; border-color: var(--crt-ink);"
                  : "background: rgba(255,255,255,0.03); color: var(--crt-ink); border-color: var(--crt-border-subtle);"}
              >
                <span
                  class="w-2.5 h-2.5 rounded-full shrink-0 border border-black/40"
                  style={`background: ${pal.swatch};`}
                  aria-hidden="true"
                />
                <span>{pal.shortName}</span>
              </button>
            );
          })}
        </div>

        {/* Attribution + Preservation Links + Export */}
        <div class="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px]">
          <div
            class="flex flex-wrap items-center gap-x-2 gap-y-1 min-w-0"
            style="color: var(--crt-ink-muted);"
          >
            {currentItem && (
              <>
                <span class="font-black" style="color: var(--crt-ink);">
                  {currentItem.title}
                </span>
                <span>· {currentItem.artist}</span>
                {currentItem.era && (
                  <span class="opacity-70">({currentItem.era})</span>
                )}
                <a
                  href={currentItem.sourceUrl || activeCategoryMeta.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  class="underline hover:opacity-100 opacity-85"
                  style="color: var(--crt-cyan);"
                >
                  asciiart.eu ↗
                </a>
              </>
            )}
          </div>

          <div class="flex flex-wrap items-center gap-1.5 ml-auto">
            {filteredArt.length > 1 && (
              <>
                <TuiButton
                  size="xs"
                  onClick={() => handleStep(-1)}
                  ariaLabel="Previous piece"
                >
                  ←
                </TuiButton>
                <TuiButton
                  size="xs"
                  onClick={() => handleStep(1)}
                  ariaLabel="Next piece"
                >
                  →
                </TuiButton>
              </>
            )}
            {currentItem && renderedGrid && (
              <>
                <TuiButton
                  size="xs"
                  onClick={() =>
                    downloadText(
                      renderedGrid.plain,
                      renderedHtml,
                      safeFilename,
                    )}
                >
                  TXT
                </TuiButton>
                <TuiButton
                  size="xs"
                  onClick={() =>
                    downloadPNG(
                      ".ascii-display",
                      safeFilename,
                      renderedGrid,
                      true,
                    )}
                >
                  PNG
                </TuiButton>
                <CopyMenu
                  plainText={renderedGrid.plain}
                  htmlContent={renderedHtml || undefined}
                  grid={renderedGrid}
                  filename={safeFilename}
                  title={currentItem.title}
                  openUp
                  compact
                />
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
