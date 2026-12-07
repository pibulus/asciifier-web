# ASCIIFIER

Turn photos and text into retro ASCII art right in your browser.

No accounts, no build hoops, and image conversion runs directly on your device.

**[Try it live at asciifier.app](https://asciifier.app)**

![ASCIIFIER Web image and text to ASCII studio](screenshots/hero.png)

## What it does

- **Image to ASCII:** Drop, paste, or snap a photo and convert it in the browser
  with switchable character sets.
- **Text to ASCII:** Generate rainbow Figlet banners with borders and custom
  color effects.
- **ASCII Museum & Export:** Browse curated starter art, copy plain text, or
  save clean TXT and PNG exports.

## Run it locally

```bash
git clone https://github.com/pibulus/asciifier-web.git
cd asciifier-web
deno task start
```

Runs at `http://localhost:8001`. Check and build with `deno task check` and
`deno task build`.

## Deep dive

- Built with Deno and Fresh. Reusable themes live in
  [`theme-system/`](./theme-system/).

## License

[MIT](LICENSE). Built by [Pablo](https://madebypablo.app) in Melbourne and
Bangkok.
