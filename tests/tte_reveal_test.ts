import {
  assert,
  assertEquals,
} from "https://deno.land/std@0.216.0/assert/mod.ts";
import { colorizeTextToGrid } from "../utils/ansi-engine.ts";
import {
  ACTIVE_TTE_EFFECTS,
  computeTteCellFrame,
  indexArtForTte,
  resolveTteEffect,
} from "../utils/tte-reveal.ts";

Deno.test("resolveTteEffect maps off, active effects, and seeded random cleanly", () => {
  assertEquals(resolveTteEffect("off"), null);
  assertEquals(resolveTteEffect("decrypt"), "decrypt");
  assertEquals(resolveTteEffect("beams"), "beams");

  const picked = resolveTteEffect("random", 2);
  assert(picked !== null);
  assertEquals(picked, ACTIVE_TTE_EFFECTS[2]);
});

Deno.test("indexArtForTte skips blank spaces and preserves ANSI cell colors", () => {
  const grid = colorizeTextToGrid("A B\nC D", "cyber");
  const indexed = indexArtForTte(grid, grid.plain, "#2BFF88");
  assertEquals(indexed.rows, 2);
  assertEquals(indexed.cols, 3);
  assertEquals(indexed.cells.length, 4);
  for (const cell of indexed.cells) {
    assert(cell.fg.startsWith("#"));
    assert(cell.rand >= 0 && cell.rand < 1);
  }
});

Deno.test("indexArtForTte handles plain text without an AnsiArtGrid", () => {
  const indexed = indexArtForTte(null, "HI\n  !", "#FF6B9D");
  assertEquals(indexed.rows, 2);
  assertEquals(indexed.cols, 3);
  assertEquals(indexed.cells.length, 3);
  assertEquals(indexed.cells[2].char, "!");
  assertEquals(indexed.cells[2].fg, "#FF6B9D");
});

Deno.test("all 6 TTE effects settle into exact final glyphs and colors at progress = 1", () => {
  const grid = colorizeTextToGrid("ASCII\nFIER!", "softstack-neon");
  const indexed = indexArtForTte(grid, grid.plain, "#2BFF88");

  for (const effect of ACTIVE_TTE_EFFECTS) {
    let sawIntermediateAnimation = false;
    for (const cell of indexed.cells) {
      const mid = computeTteCellFrame(
        effect,
        cell,
        0.42,
        indexed.cols,
        indexed.rows,
        "#FF6B9D",
        16,
      );
      if (
        !mid.visible || mid.char !== cell.char || mid.offsetY !== 0 ||
        mid.color !== cell.fg || mid.alpha < 1
      ) {
        sawIntermediateAnimation = true;
      }

      const end = computeTteCellFrame(
        effect,
        cell,
        1,
        indexed.cols,
        indexed.rows,
        "#FF6B9D",
        16,
      );
      assertEquals(end.visible, true);
      assertEquals(end.char, cell.char);
      assertEquals(end.color, cell.fg);
      assertEquals(end.alpha, 1);
      assertEquals(end.offsetX, 0);
      assertEquals(end.offsetY, 0);
      assertEquals(end.flare, false);
    }
    assert(
      sawIntermediateAnimation,
      `Expected ${effect} to animate at progress=0.42`,
    );
  }
});
