# ASCIIFIER

Quick. Free. Nostalgic. A cohesive CRT terminal studio for turning photos, live
webcam video, and typed banners into glorious text art — right in your browser.

No accounts, no subscriptions, no trackers, and everything runs locally on your
device.

**[Try it live at asciifier.app](https://asciifier.app)**

![ASCIIFIER Unified CRT Terminal Panel](screenshots/hero.png)

## What it does

- **Unified CRT Terminal Panel:** Mouse + keyboard reactive terminal shell with
  5 chassis skins, 3 CRT glass shader tiers (`Subtle`, `Heavy`, `Raw`), `⌘K` /
  `/` fuzzy command palette, hardware sound mute toggle, and Fullscreen CRT
  Display mode (`F`).
- **Image to ASCII (`[1]`):** Drop, paste, pick a photo, or try built-in instant
  demo samples with live ASCII block sliders, 8 character ramps, and 8
  color/ANSI palette modes.
- **Webcam Scrying Mirror (`[2]`):** Fill the entire CRT panel (or go
  Fullscreen) with a live real-time ASCII camera feed (plus a procedural Synth
  Signal preview mode), Spacebar freeze-frame snapshot, mirror flip, and instant
  export.
- **Text & ANSI Forge (`[3]`):** 42 curated client-side fonts (36 `.flf` FIGlet
  classics + 6 native full-color BBS ANSI fonts + custom TheDraw `.TDF` upload),
  11 ANSI palettes, 6 borders, favorites, Cherry MX typing clicks, and a live
  42-font comparison wall.
- **ASCII Museum (`[4]`):** Split-pane BBS archive of curated big-art pieces
  with ANSI palette recoloring, artist attribution, and asciiart.eu preservation
  links.
- **Retro ASCII Arcade (`[5]`):** Play Snake, Conway's Game of Life, and Tetris
  right inside the CRT panel.
- **6-Format Export:** One-click Copy Menu for Plain Text, HTML, 2x CRT PNG,
  Discord Colored ANSI (`` ```ansi ``), Bash (`echo -e`), and Python scripts,
  plus TXT/PNG downloads.

## Run it locally

```bash
git clone https://github.com/pibulus/asciifier-web.git
cd asciifier-web
deno task start
```

Runs at `http://localhost:8001`. Check, test, and build with:

```bash
deno task css
deno task check
deno test --allow-read tests/
deno task build
```

## Deep dive

- Built with Deno and Fresh 1.7 + Preact Signals + Tailwind CSS.
- Client-side FIGlet + TheDraw ANSI engine in
  [`utils/figlet-engine.ts`](./utils/figlet-engine.ts) and
  [`utils/ansi-engine.ts`](./utils/ansi-engine.ts).
- CRT chassis & phosphor themes in
  [`utils/crt-themes.ts`](./utils/crt-themes.ts).

## License

[MIT](LICENSE). Built by [Pablo](https://madebypablo.app) in Melbourne.
