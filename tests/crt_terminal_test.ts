import {
  assertEquals,
  assertGreater,
  assertStringIncludes,
} from "$std/assert/mod.ts";
import {
  CRT_THEMES,
  DOOM_HERO_LINES,
  getCrtTheme,
} from "../utils/crt-themes.ts";
import { isOutsideDropzone } from "../utils/dropzone-guard.ts";
import { scoreFuzzyCommand } from "../components/TuiCommandPalette.tsx";
import { DEMO_SAMPLES, renderSynthScryGrid } from "../utils/image-processor.ts";
import { ANSI_PALETTES, gridToHtml } from "../utils/ansi-engine.ts";
import { SoundEngine } from "../utils/sounds.ts";

Deno.test("CRT chassis themes ship 5 valid presets anchored by mockup-sunset", () => {
  assertEquals(CRT_THEMES.length, 5);
  const def = getCrtTheme("mockup-sunset");
  assertEquals(def.id, "mockup-sunset");
  assertEquals(def.screenBg, "#0A0B0F");
  assertEquals(def.heroRowColors.length, DOOM_HERO_LINES.length);
  assertEquals(getCrtTheme("nonexistent").id, "mockup-sunset");

  for (const theme of CRT_THEMES) {
    assertEquals(theme.heroRowColors.length, 6);
    assertStringIncludes(theme.bezelGradient, "linear-gradient");
  }
});

Deno.test("ASCIIFIER signature sunset ANSI palette exists and colors synth scry frames", () => {
  const pal = ANSI_PALETTES.find((p) => p.id === "asciifier");
  assertEquals(Boolean(pal), true);
  assertGreater(pal!.stops.length, 3);

  const grid = renderSynthScryGrid(48, 20, 1.25, "blocks", "asciifier", false);
  assertEquals(grid.width, 48);
  assertEquals(grid.height, 20);
  assertEquals(grid.hasNativeColor, true);
  assertEquals(grid.plain.split("\n").length, 20);

  const html = gridToHtml(grid);
  assertStringIncludes(html, "<span style=");

  // Demo sample catalog covers 4 instant samples
  assertEquals(DEMO_SAMPLES.length, 4);
});

Deno.test("TUI command palette fuzzy scoring ranks exact and contiguous matches first", () => {
  const mirrorCmd = {
    label: "Webcam Scrying Mirror",
    group: "MODE" as const,
    hint: "Live ASCII camera feed",
    keywords: "cam video",
  };
  const arcadeCmd = {
    label: "Retro ASCII Arcade",
    group: "MODE" as const,
    hint: "Snake and Tetris",
    keywords: "play game",
  };

  const mirrorScore = scoreFuzzyCommand("mirror", mirrorCmd);
  const arcadeScore = scoreFuzzyCommand("mirror", arcadeCmd);
  assertGreater(mirrorScore, 50);
  assertEquals(arcadeScore, 0);

  const fuzzyScore = scoreFuzzyCommand("wsm", mirrorCmd);
  assertGreater(fuzzyScore, 0);
});

Deno.test("dropzone guard identifies inside vs outside [data-dropzone] targets", () => {
  const insideTarget = {
    closest: (
      sel: string,
    ) => (sel === "[data-dropzone]" ? ({} as Element) : null),
  } as unknown as EventTarget;
  const outsideTarget = {
    closest: () => null,
  } as unknown as EventTarget;

  assertEquals(isOutsideDropzone(insideTarget), false);
  assertEquals(isOutsideDropzone(outsideTarget), true);
  assertEquals(isOutsideDropzone(null), true);
});

Deno.test("SoundEngine supports mute toggle cleanly without AudioContext in Deno", () => {
  const engine = new SoundEngine();
  engine.setMuted(false);
  assertEquals(engine.isMuted(), false);
  const nextMuted = engine.toggleMute();
  assertEquals(nextMuted, true);
  assertEquals(engine.isMuted(), true);
  // Safe no-op calls when muted
  engine.click();
  engine.modeSwitch();
  engine.shutter();
  engine.powerChime();
  engine.setMuted(false);
});
