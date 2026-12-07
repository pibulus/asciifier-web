import { useEffect, useMemo, useState } from "preact/hooks";
import { sounds } from "../utils/sounds.ts";
import { analytics } from "../utils/analytics.ts";
import { ASCII_MUSEUM_CATEGORIES } from "../utils/constants.ts";
import {
  type AsciiArt,
  asciiCollection,
  searchAsciiCollection,
} from "../utils/ascii-collection.ts";
import { TerminalDisplay } from "../components/TerminalDisplay.tsx";
import {
  ANSI_PALETTES,
  colorizeTextToGrid,
  gridToHtml,
  PALETTE_MAP,
  type PaletteId,
} from "../utils/ansi-engine.ts";

export default function AsciiGallery() {
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedPalette, setSelectedPalette] = useState<PaletteId>(
    "softstack-neon",
  );
  const [currentId, setCurrentId] = useState<string>(
    asciiCollection[0]?.id ?? "",
  );

  useEffect(() => {
    analytics.init();
  }, []);

  const filteredArt = useMemo(
    () => searchAsciiCollection(selectedCategory, searchQuery),
    [selectedCategory, searchQuery],
  );

  // Keep current piece valid whenever category or search filter changes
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

  const activePaletteMeta = PALETTE_MAP[selectedPalette] ?? ANSI_PALETTES[0];
  const activeCategoryMeta =
    ASCII_MUSEUM_CATEGORIES.find((c) => c.value === selectedCategory) ??
      ASCII_MUSEUM_CATEGORIES[0];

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

  const handleStep = (delta: number) => {
    sounds.click();
    if (filteredArt.length <= 1) return;
    const nextIdx = (currentIndex + delta + filteredArt.length) %
      filteredArt.length;
    setCurrentId(filteredArt[nextIdx].id);
  };

  const safeFilename = (currentItem?.title ?? "ascii-art")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

  return (
    <div class="max-w-6xl mx-auto px-2 sm:px-4 py-3 sm:py-6 space-y-4 sm:space-y-5">
      {/* Category Pills + Big Shuffle + Search */}
      <div class="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
        <div class="flex flex-wrap items-center gap-1.5 sm:gap-2">
          {ASCII_MUSEUM_CATEGORIES.map((cat) => {
            const active = selectedCategory === cat.value;
            return (
              <button
                type="button"
                key={cat.value}
                onClick={() => {
                  sounds.click();
                  setSelectedCategory(cat.value);
                }}
                onMouseEnter={() => sounds.hover()}
                class="px-3 py-2 rounded-xl border-3 font-mono text-xs sm:text-sm font-black transition-all active:scale-95 shadow-brutal-sm"
                style={active
                  ? "background-color: var(--color-accent, #FF4FA3); color: #1E1714; border-color: var(--color-border, #1E1714);"
                  : "background-color: var(--color-secondary, #FBF1E4); color: var(--color-text, #1E1714); border-color: var(--color-border, #1E1714);"}
              >
                {cat.name}
              </button>
            );
          })}
        </div>

        <div class="flex items-stretch gap-2.5">
          <input
            type="search"
            value={searchQuery}
            maxLength={40}
            onInput={(e) =>
              setSearchQuery((e.target as HTMLInputElement).value)}
            placeholder="Filter art..."
            aria-label="Filter curated gallery"
            class="flex-1 lg:w-48 px-3.5 py-2 border-3 rounded-xl font-mono font-bold text-xs sm:text-sm shadow-brutal-sm focus:outline-none"
            style="background-color: var(--color-secondary, #FBF1E4); border-color: var(--color-border, #1E1714); color: var(--color-text, #1E1714);"
          />
          <button
            type="button"
            onClick={handleShuffle}
            onMouseEnter={() => sounds.hover()}
            disabled={filteredArt.length <= 1}
            class="px-5 py-2 border-3 rounded-xl font-mono font-black text-xs sm:text-sm shadow-brutal hover:shadow-brutal-lg hover:-translate-y-0.5 transition-all active:scale-95 disabled:opacity-50 whitespace-nowrap"
            style="background-color: #FFD84D; color: #1E1714; border-color: var(--color-border, #1E1714);"
          >
            SHUFFLE
          </button>
        </div>
      </div>

      {/* Quick ANSI Palette Swap Bar */}
      <div
        class="p-2.5 sm:p-3 border-3 rounded-2xl shadow-brutal flex flex-wrap items-center gap-1.5 sm:gap-2"
        style="background-color: var(--color-secondary, #FBF1E4); border-color: var(--color-border, #1E1714);"
      >
        <span
          class="font-mono text-[10px] sm:text-xs font-black uppercase tracking-wider px-1.5 opacity-75"
          style="color: var(--color-text, #1E1714);"
        >
          Palette
        </span>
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
              class={`px-2.5 py-1.5 rounded-xl border-2 font-mono text-[11px] sm:text-xs font-black transition-all active:scale-95 flex items-center gap-1.5 ${
                active ? "-translate-y-0.5" : "opacity-85 hover:opacity-100"
              }`}
              style={active
                ? "background-color: #1E1714; color: #FFFEF7; border-color: #1E1714; box-shadow: 2px 2px 0 var(--color-accent, #FF4FA3);"
                : "background-color: var(--color-base-solid, #FFFEF7); color: var(--color-text, #1E1714); border-color: var(--color-border, #1E1714);"}
            >
              <span
                class="w-3 h-3 rounded-full border border-[#1E1714]/40 flex-shrink-0"
                style={`background: ${pal.swatch};`}
                aria-hidden="true"
              />
              <span>{pal.shortName}</span>
            </button>
          );
        })}
      </div>

      {/* Unified Output Stage */}
      <TerminalDisplay
        content={renderedGrid?.plain ?? ""}
        htmlContent={renderedHtml || undefined}
        ansiGrid={renderedGrid}
        filename={safeFilename}
        badge={currentItem
          ? `${currentItem.title} (${currentIndex + 1}/${filteredArt.length})`
          : "NO MATCH"}
        terminalPath="~/stage/gallery.ans"
        onShuffle={handleShuffle}
        shuffleLabel="SHUFFLE ART"
        showShuffleButton={filteredArt.length > 1}
        showExportButtons={Boolean(currentItem)}
        glowColor={activePaletteMeta.glow}
        footerLeft={filteredArt.length > 1
          ? (
            <div class="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => handleStep(-1)}
                class="px-3 py-2.5 sm:py-3 border-3 sm:border-4 rounded-xl sm:rounded-2xl font-mono font-black text-xs sm:text-sm shadow-brutal-lg hover:-translate-y-0.5 transition-all active:scale-95"
                style="background-color: var(--color-secondary, #FBF1E4); color: #1E1714; border-color: var(--color-border, #1E1714);"
                title="Previous piece"
                aria-label="Previous piece"
              >
                ←
              </button>
              <button
                type="button"
                onClick={() => handleStep(1)}
                class="px-3 py-2.5 sm:py-3 border-3 sm:border-4 rounded-xl sm:rounded-2xl font-mono font-black text-xs sm:text-sm shadow-brutal-lg hover:-translate-y-0.5 transition-all active:scale-95"
                style="background-color: var(--color-secondary, #FBF1E4); color: #1E1714; border-color: var(--color-border, #1E1714);"
                title="Next piece"
                aria-label="Next piece"
              >
                →
              </button>
            </div>
          )
          : undefined}
        emptyState={
          <div class="text-center font-mono text-sm text-[#9DE8C7]/75 space-y-3">
            <p>No pieces match "{searchQuery}".</p>
            <button
              type="button"
              onClick={() => {
                sounds.click();
                setSearchQuery("");
                setSelectedCategory("all");
              }}
              class="px-4 py-2 rounded-xl border-2 font-mono text-xs font-black"
              style="background-color: #FFD84D; color: #1E1714; border-color: #1E1714;"
            >
              RESET FILTER
            </button>
          </div>
        }
      />

      {/* Clean Attribution & Preservation Archive Links */}
      {currentItem && (
        <div
          class="px-4 py-3 border-3 rounded-2xl shadow-brutal-sm flex flex-wrap items-center justify-between gap-2 font-mono text-xs sm:text-sm"
          style="background-color: var(--color-secondary, #FBF1E4); border-color: var(--color-border, #1E1714); color: var(--color-text, #1E1714);"
        >
          <div>
            <span class="font-black">{currentItem.title}</span>
            <span class="opacity-70">· {currentItem.artist}</span>
            {currentItem.era && (
              <span class="opacity-55">({currentItem.era})</span>
            )}
          </div>
          <div class="flex items-center gap-3">
            <a
              href={currentItem.sourceUrl || activeCategoryMeta.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              class="underline font-black hover:opacity-75"
            >
              ASCII Art Archive ↗
            </a>
            <a
              href="https://www.asciiart.eu/ascii-art-collection"
              target="_blank"
              rel="noopener noreferrer"
              class="underline font-bold opacity-80 hover:opacity-100"
            >
              BBS Preservation ↗
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
