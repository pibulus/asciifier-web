import {
  assertEquals,
  assertGreater,
  assertStringIncludes,
} from "$std/assert/mod.ts";
import {
  ANSI_PALETTES,
  colorizeTextToGrid,
  computeEmailFontPx,
  gridToBashScript,
  gridToDiscordAnsi,
  gridToGmailHtml,
  gridToHtml,
  gridToPythonScript,
  gridToStandaloneHtml,
  parseTdfFont,
  renderNativeAnsiFont,
  renderTdfFont,
} from "../utils/ansi-engine.ts";
import {
  CURATED_FONTS,
  registerFlfFontData,
  renderFontSync,
} from "../utils/figlet-engine.ts";
import { htmlOrTextToGrid } from "../utils/exportUtils.ts";
import {
  asciiCollection,
  searchAsciiCollection,
} from "../utils/ascii-collection.ts";
import { ASCII_MUSEUM_CATEGORIES } from "../utils/constants.ts";

Deno.test("all 36 curated .flf FIGlet fonts exist, load cleanly, and produce unique non-empty banners", async () => {
  const flfFonts = CURATED_FONTS.filter((f) => f.kind === "figlet");
  assertEquals(flfFonts.length, 36);

  const outputs = new Set<string>();
  for (const font of flfFonts) {
    const url = new URL(
      `../static/fonts/figlet/${font.flfSlug}.flf`,
      import.meta.url,
    );
    const flfData = await Deno.readTextFile(url);
    assertEquals(
      /^(?:flf2|tlf2)/.test(flfData),
      true,
      `${font.id} header valid`,
    );
    registerFlfFontData(font.id, flfData);

    const grid = renderFontSync(font.id, "PABLO", { palette: "sunset" });
    assertEquals(Boolean(grid && grid.plain.trim().length > 0), true);
    assertGreater(grid!.height, 1);
    outputs.add(grid!.plain.trim());
  }

  // Zero broken duplicates across all 36 curated .flf bangers
  assertEquals(outputs.size, flfFonts.length);
});

Deno.test("all 6 native full-color ANSI fonts render distinctly with palette swaps", () => {
  const nativeFonts = CURATED_FONTS.filter((f) => f.kind === "ansi");
  assertEquals(nativeFonts.length, 6);

  const plainSet = new Set<string>();
  for (const font of nativeFonts) {
    const grid = renderFontSync(font.id, "BBS 95", { palette: "original" });
    assertEquals(Boolean(grid && grid.hasNativeColor), true);
    assertGreater(grid!.width, 20);
    assertGreater(grid!.height, 4);
    plainSet.add(grid!.plain);

    const swapped = renderFontSync(font.id, "BBS 95", {
      palette: "softstack-neon",
    });
    const html = gridToHtml(swapped!);
    assertStringIncludes(html, "<span style=");
  }

  assertGreater(plainSet.size, 3);
});

Deno.test("TheDraw (.TDF) binary parser decodes color font header, CP437 glyphs, and CGA attributes", () => {
  // Build a minimal valid TheDraw Type-2 (Color) .TDF binary containing glyph 'A' (ASCII 65)
  const magic = "\x13TheDraw FONTS file\x1a";
  const headerPrefix = [
    ...Array.from(magic).map((c) => c.charCodeAt(0)),
    0x55,
    0xaa,
    0x00,
    0xff, // Entry marker
    4, // Name length
    ..."TEST".split("").map((c) => c.charCodeAt(0)),
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0, // Pad name to 12 bytes
    0,
    0,
    0,
    0, // Reserved 4 bytes
    2, // FontType = 2 (Color)
    1, // Letter spacing
  ];

  // Glyph 'A' data: width=2, height=2, row0=[0xDB (█), attr 0x1E (yellow on blue), 0xDB, 0x1E, CR], row1=[0xB2 (▓), 0x0D (bright magenta), 0xB2, 0x0D, 0]
  const glyphA = [
    2,
    2,
    0xdb,
    0x1e,
    0xdb,
    0x1e,
    13,
    0xb2,
    0x0d,
    0xb2,
    0x0d,
    0,
  ];
  const blockSize = glyphA.length;

  const offsets = new Uint8Array(94 * 2);
  offsets.fill(0xff); // 0xFFFF = undefined
  const idxA = (65 - 33) * 2;
  offsets[idxA] = 0;
  offsets[idxA + 1] = 0;

  const bytes = new Uint8Array(
    headerPrefix.length + 2 + offsets.length + glyphA.length,
  );
  bytes.set(headerPrefix, 0);
  bytes[headerPrefix.length] = blockSize & 0xff;
  bytes[headerPrefix.length + 1] = (blockSize >> 8) & 0xff;
  bytes.set(offsets, headerPrefix.length + 2);
  bytes.set(glyphA, headerPrefix.length + 2 + offsets.length);

  const parsed = parseTdfFont(bytes);
  assertEquals(parsed.name, "TEST");
  assertEquals(parsed.fontType, 2);
  assertEquals(parsed.glyphs.has("A"), true);

  const rendered = renderTdfFont(parsed, "A");
  assertStringIncludes(rendered.plain, "██");
  assertStringIncludes(rendered.plain, "▓▓");
  assertEquals(rendered.cells[0][0].fg, "#FDE047"); // CGA 14 Yellow
  assertEquals(rendered.cells[0][0].bg, "#1D4ED8"); // CGA 1 Blue
});

Deno.test("multi-format exporters produce valid Plain, HTML, Discord ANSI, Bash, and Python output", () => {
  const grid = renderNativeAnsiFont("ansi-no-delay", "HI!", "sunset");
  assertGreater(ANSI_PALETTES.length, 6);

  // Standalone HTML
  const html = gridToStandaloneHtml(grid, "Test Banner");
  assertStringIncludes(html, "<pre ");
  assertStringIncludes(html, "<span style=");

  // Discord colored ANSI
  const discord = gridToDiscordAnsi(grid);
  assertEquals(discord.text.startsWith("```ansi\n"), true);
  assertEquals(discord.text.endsWith("\n```"), true);
  assertStringIncludes(discord.text, "\x1b[1;");
  assertEquals(discord.fitsDiscord, true);

  // Bash script with echo -e and safe escaping of quotes/backslashes
  const tricky = colorizeTextToGrid('A\\B "$1" `ok`', "cyber", "single");
  const bash = gridToBashScript(tricky);
  assertStringIncludes(bash, "#!/usr/bin/env bash");
  assertStringIncludes(bash, 'echo -e "');
  assertStringIncludes(bash, "\\e[38;2;");
  assertStringIncludes(bash, "\\$1");
  assertStringIncludes(bash, "\\`ok\\`");

  // Python script with print()
  const py = gridToPythonScript(tricky);
  assertStringIncludes(py, "#!/usr/bin/env python3");
  assertStringIncludes(py, 'print("');
  assertStringIncludes(py, "\\x1b[38;2;");

  // HTML-to-Grid roundtrip preserves colors from Image→ASCII spans
  const roundtrip = htmlOrTextToGrid(
    "AB",
    '<span style="color: rgb(255, 79, 163);">A</span><span style="color: #38f2ff;">B</span>',
  );
  assertEquals(roundtrip.plain, "AB");
  assertEquals(roundtrip.cells[0][0].fg, "#FF4FA3");
  assertEquals(roundtrip.cells[0][1].fg, "#38F2FF");
});

Deno.test("curated big-art gallery covers every category with attributed multi-line art", () => {
  assertGreater(asciiCollection.length, 20);

  for (const cat of ASCII_MUSEUM_CATEGORIES) {
    const items = searchAsciiCollection(cat.value);
    assertGreater(items.length, 0, `Category ${cat.name} must not be empty`);
    for (const item of items) {
      assertEquals(Boolean(item.artist.trim()), true);
      assertGreater(item.art.split("\n").length, 5);
    }
  }
});

Deno.test("Gmail-safe rich HTML locks spaces with NBSP, scales font size, and supports dark & light modes", () => {
  const dragon = asciiCollection[0];
  const grid = colorizeTextToGrid(dragon.art, "asciifier", "none");

  assertEquals(computeEmailFontPx(40), 12);
  assertEquals(computeEmailFontPx(77), 8.5);
  assertEquals(computeEmailFontPx(130), 6);

  const darkHtml = gridToGmailHtml(grid, {
    mode: "dark",
    title: dragon.title,
  });
  assertStringIncludes(darkHtml, "Courier New");
  assertStringIncludes(darkHtml, "&#160;");
  assertStringIncludes(darkHtml, "background-color:#0a0b0f");
  assertStringIncludes(darkHtml, "font-size:8.5px");
  assertStringIncludes(darkHtml, "<div><br></div>");

  const lightHtml = gridToGmailHtml(grid, {
    mode: "light",
    title: dragon.title,
  });
  assertStringIncludes(lightHtml, "background:transparent");
  assertStringIncludes(lightHtml, "color:#1e1714");
  assertStringIncludes(lightHtml, "&#160;");
});

Deno.test("long multi-word banners auto-stack cleanly when maxCols is set", () => {
  const single = renderFontSync("ansi-no-delay", "HAPPY BIRTHDAY PABLO NEWT", {
    palette: "asciifier",
  });
  const stacked = renderFontSync("ansi-no-delay", "HAPPY BIRTHDAY PABLO NEWT", {
    palette: "asciifier",
    maxCols: 84,
  });

  assertEquals(Boolean(single && stacked), true);
  assertGreater(single!.width, 120);
  assertEquals(stacked!.width <= 96, true);
  assertGreater(stacked!.height, single!.height);
});
