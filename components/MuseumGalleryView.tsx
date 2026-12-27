// ===================================================================
// MUSEUM GALLERY VIEW - In-Panel BBS Split-Pane ASCII Archive
// ===================================================================
// Compressed terminal archive browser: single-line category choice
// picker + piece stepper + collapsible BBS index (open by default on
// desktop, on-demand drawer on mobile) + ANSI palette picker + export.

import { useEffect, useMemo, useState } from "preact/hooks";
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
import { TuiFitArt } from "./TuiFitArt.tsx";
import { type TteEffectId } from "../utils/tte-reveal.ts";
import {
  TuiButton,
  TuiDivider,
  TuiSelect,
  type TuiSelectOption,
} from "./TuiPrimitives.tsx";

const CATEGORY_OPTIONS: TuiSelectOption<string>[] = ASCII_MUSEUM_CATEGORIES.map(
  (c) => ({
    value: c.value,
    label: c.name.toLowerCase(),
  }),
);

const PALETTE_SELECT_OPTIONS: TuiSelectOption<PaletteId>[] = ANSI_PALETTES.map(
  (p) => ({
    value: p.id,
    label: p.shortName.toLowerCase(),
    ansiColors: [p.stops[0], p.stops[p.stops.length - 1] ?? p.stops[0]],
  }),
);

interface MuseumGalleryViewProps {
  tteEffect?: TteEffectId;
  blocked?: boolean;
  onTelemetry?: (text: string) => void;
}

export function MuseumGalleryView(
  { tteEffect = "off", blocked = false, onTelemetry }: MuseumGalleryViewProps,
) {
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedPalette, setSelectedPalette] = useState<PaletteId>(
    "asciifier",
  );
  const [currentId, setCurrentId] = useState<string>(
    asciiCollection[0]?.id ?? "",
  );
  // Start open on desktop split-pane, collapsed on mobile so artwork owns the glass
  const [showIndex, setShowIndex] = useState(false);
  const [zoom, setZoom] = useState(100);
  const [replayTick, setReplayTick] = useState(0);

  useEffect(() => {
    analytics.init();
    if (
      typeof globalThis.innerWidth === "number" && globalThis.innerWidth >= 768
    ) {
      setShowIndex(true);
    }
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
      onTelemetry?.("0 matches");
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
      } else if (e.key.toLowerCase() === "c") {
        e.preventDefault();
        sounds.click();
        setSelectedPalette((prev) => {
          const idx = ANSI_PALETTES.findIndex((p) => p.id === prev);
          return ANSI_PALETTES[(idx + 1) % ANSI_PALETTES.length].id;
        });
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
      {/* Compressed Single-Line Top Bar (Replaces 6 Category Pills + Filter Boxes) */}
      <div
        class="shrink-0 border-b px-3 sm:px-5 py-1 flex flex-wrap items-center justify-between gap-2 font-mono text-[11px]"
        style="border-color: var(--crt-border-subtle); background: rgba(255, 255, 255, 0.015);"
      >
        <div class="flex items-center gap-2 min-w-0">
          <TuiSelect
            label="cat"
            value={selectedCategory}
            options={CATEGORY_OPTIONS}
            onChange={setSelectedCategory}
            menuTitle="ARCHIVE CATEGORY"
          />

          {filteredArt.length > 0 && (
            <div class="inline-flex items-center gap-0.5">
              <button
                type="button"
                onClick={() => {
                  sounds.click();
                  handleStep(-1);
                }}
                onMouseEnter={() => sounds.hover()}
                aria-label="Previous piece"
                class="tui-cmd px-1 min-h-[28px] inline-flex items-center font-bold opacity-75 hover:opacity-100"
                style="color: var(--crt-secondary);"
              >
                ◀
              </button>
              <span
                class="text-[10px] font-bold opacity-65 tabular-nums px-0.5"
                style="color: var(--crt-ink-muted);"
              >
                {currentIndex + 1}/{filteredArt.length}
              </span>
              <button
                type="button"
                onClick={() => {
                  sounds.click();
                  handleStep(1);
                }}
                onMouseEnter={() => sounds.hover()}
                aria-label="Next piece"
                class="tui-cmd px-1 min-h-[28px] inline-flex items-center font-bold opacity-75 hover:opacity-100"
                style="color: var(--crt-secondary);"
              >
                ▶
              </button>
            </div>
          )}
        </div>

        <div class="flex items-center gap-1 ml-auto">
          <TuiButton
            size="xs"
            tone="secondary"
            disabled={filteredArt.length <= 1}
            onClick={handleShuffle}
            title="Shuffle piece (R)"
          >
            shuffle
          </TuiButton>
          <TuiDivider />
          <TuiButton
            size="xs"
            active={showIndex}
            onClick={() => setShowIndex((v) => !v)}
            title="Toggle archive index list (L)"
          >
            list:{filteredArt.length}
          </TuiButton>
        </div>
      </div>

      {/* Split Pane: BBS Index Sidebar + Main CRT Art Viewport */}
      <div class="flex-1 min-h-0 flex flex-col md:flex-row overflow-hidden">
        {/* Collapsible BBS Archive Directory */}
        {showIndex && (
          <aside
            class="shrink-0 md:w-56 lg:w-64 max-h-48 md:max-h-none border-b md:border-b-0 md:border-r flex flex-col overflow-hidden"
            style="border-color: var(--crt-border-subtle); background: rgba(12, 12, 18, 0.92);"
            aria-label="ASCII Museum piece index"
          >
            {/* Inline terminal filter inside directory */}
            <div
              class="shrink-0 px-2.5 py-1.5 border-b flex items-center gap-1.5 font-mono text-[11px]"
              style="border-color: rgba(255, 255, 255, 0.07);"
            >
              <span
                class="opacity-55 font-bold"
                style="color: var(--crt-accent);"
                aria-hidden="true"
              >
                /
              </span>
              <input
                type="search"
                value={searchQuery}
                maxLength={40}
                onInput={(e) =>
                  setSearchQuery((e.target as HTMLInputElement).value)}
                placeholder="filter archive..."
                aria-label="Filter curated gallery"
                class="tui-bare-input flex-1 min-w-0 bg-transparent font-mono text-[11px] focus:outline-none placeholder:opacity-45"
                style="color: var(--crt-ink);"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  class="text-[10px] opacity-60 hover:opacity-100"
                  aria-label="Clear filter"
                >
                  ✕
                </button>
              )}
            </div>

            <div class="flex-1 min-h-0 overflow-y-auto custom-scrollbar p-1.5 space-y-0.5">
              {filteredArt.map((item, idx) => {
                const isSel = item.id === currentItem?.id;
                return (
                  <button
                    type="button"
                    key={item.id}
                    onClick={() => {
                      sounds.click();
                      setCurrentId(item.id);
                      // On mobile, collapse drawer right away so selected art takes full screen
                      if (
                        typeof globalThis.innerWidth === "number" &&
                        globalThis.innerWidth < 768
                      ) {
                        setShowIndex(false);
                      }
                    }}
                    onMouseEnter={() => sounds.hover()}
                    class="w-full text-left px-2 py-1 rounded-[2px] font-mono text-[11px] flex items-center justify-between gap-2 transition-colors"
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
                      class={`text-[9px] shrink-0 tabular-nums ${
                        isSel ? "opacity-80" : "opacity-40"
                      }`}
                    >
                      {idx + 1}
                    </span>
                  </button>
                );
              })}
            </div>
          </aside>
        )}

        {/* Right CRT Art Display */}
        <div class="flex-1 min-h-0 relative flex overflow-hidden">
          {/* Whisper-quiet zoom strip */}
          <div
            class="absolute top-1.5 right-3 z-20 inline-flex items-center gap-0.5 font-mono text-[10px] px-1 rounded-[2px]"
            style="background: rgba(10, 11, 15, 0.78);"
          >
            {tteEffect !== "off" && (
              <>
                <TuiButton
                  size="xs"
                  tone="cyan"
                  onClick={() => {
                    sounds.click();
                    setReplayTick((t) => t + 1);
                  }}
                  title="Replay TTE reveal"
                  ariaLabel="Replay TTE reveal"
                >
                  ↻
                </TuiButton>
                <TuiDivider />
              </>
            )}
            <TuiButton
              size="xs"
              onClick={() => setZoom((z) => Math.max(50, z - 15))}
              title="Zoom out"
              ariaLabel="Zoom out"
            >
              −
            </TuiButton>
            <span
              class="font-bold opacity-50 tabular-nums px-0.5"
              style="color: var(--crt-ink-muted);"
            >
              {zoom}%
            </span>
            <TuiButton
              size="xs"
              onClick={() => setZoom((z) => Math.min(200, z + 15))}
              title="Zoom in"
              ariaLabel="Zoom in"
            >
              +
            </TuiButton>
          </div>

          {currentItem && renderedGrid
            ? (
              <TuiFitArt
                plain={renderedGrid.plain}
                html={renderedHtml}
                grid={renderedGrid}
                zoom={zoom}
                fitHeight
                maxScale={1.45}
                baseFontPx={14}
                lineHeight={1.14}
                padTop={30}
                padBottom={12}
                padX={16}
                preStyle="color: var(--crt-ink); text-shadow: 0 0 8px var(--crt-accent-soft);"
                title={currentItem.title}
                tteEffect={tteEffect}
                tteTrigger={`${currentItem.id}:${selectedPalette}:${replayTick}`}
              />
            )
            : (
              <div class="m-auto text-center font-mono text-xs space-y-2">
                <p style="color: var(--crt-ink-muted);">
                  no museum pieces match &quot;{searchQuery}&quot;.
                </p>
                <TuiButton
                  size="xs"
                  tone="secondary"
                  framed
                  onClick={() => {
                    setSearchQuery("");
                    setSelectedCategory("all");
                  }}
                >
                  reset filter
                </TuiButton>
              </div>
            )}
        </div>
      </div>

      {/* Bottom Compact Attribution + Palette Picker + Export Strip */}
      <div
        class="shrink-0 border-t px-3 sm:px-5 py-1.5 space-y-1"
        style="border-color: var(--crt-border-subtle); background: rgba(10, 11, 15, 0.94);"
      >
        {/* Slim single-line attribution */}
        {currentItem && (
          <div
            class="flex items-center justify-between gap-2 font-mono text-[10px] sm:text-[11px] min-w-0"
            style="color: var(--crt-ink-muted);"
          >
            <div class="truncate min-w-0">
              <span class="font-bold" style="color: var(--crt-ink);">
                {currentItem.title}
              </span>
              <span class="opacity-70">· {currentItem.artist}</span>
              {currentItem.era && (
                <span class="hidden sm:inline opacity-55">
                  {" "}
                  ({currentItem.era})
                </span>
              )}
            </div>
            <a
              href={currentItem.sourceUrl || activeCategoryMeta.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              class="shrink-0 hover:underline opacity-80 hover:opacity-100"
              style="color: var(--crt-cyan);"
            >
              asciiart.eu ↗
            </a>
          </div>
        )}

        {/* Controls row: Terminal Palette Picker + Export */}
        <div
          class="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 pt-1 border-t"
          style="border-color: rgba(255, 255, 255, 0.06);"
        >
          <TuiSelect
            label="color"
            value={selectedPalette}
            options={PALETTE_SELECT_OPTIONS}
            onChange={setSelectedPalette}
            openUp
            menuTitle="ANSI PALETTE"
            title="Choose ANSI color palette (C to cycle)"
          />

          {currentItem && renderedGrid && (
            <div class="flex items-center gap-1 ml-auto">
              <TuiButton
                size="xs"
                onClick={() =>
                  downloadText(
                    renderedGrid.plain,
                    renderedHtml,
                    safeFilename,
                  )}
              >
                txt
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
                png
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
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
