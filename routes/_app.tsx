// deno-lint-ignore-file react-no-danger
import { type PageProps } from "$fresh/server.ts";
import { asset } from "$fresh/runtime.ts";
import { KofiModal } from "../islands/KofiModal.tsx";
import { AboutModal } from "../islands/AboutModal.tsx";
import { ToastContainer } from "../components/Toast.tsx";

export default function App({ Component }: PageProps) {
  // Only ever expose public PostHog project capture keys ("phc_...") to the
  // browser. Never serialize personal API keys ("phx_...") into public HTML.
  const rawPosthogKey = Deno.env.get("POSTHOG_KEY")?.trim();
  const publicPosthogKey = rawPosthogKey?.startsWith("phc_")
    ? rawPosthogKey
    : undefined;
  const analyticsEnv = publicPosthogKey
    ? {
      POSTHOG_KEY: publicPosthogKey,
      POSTHOG_HOST: Deno.env.get("POSTHOG_HOST"),
    }
    : {};
  const analyticsEnvScript = `globalThis.ENV = ${
    JSON.stringify(analyticsEnv).replaceAll("<", "\\u003c")
  };`;
  const serviceWorkerScript = `
    if ('serviceWorker' in navigator) {
      globalThis.addEventListener('load', () => {
        if (location.hostname === 'localhost' || location.hostname === '127.0.0.1') {
          navigator.serviceWorker.getRegistrations()
            .then((registrations) => registrations.forEach((registration) => registration.unregister()))
            .catch(() => {});
          return;
        }

        navigator.serviceWorker.register('/sw.js')
          .catch(() => {});
      });
    }
  `;

  return (
    <html lang="en">
      <head>
        <meta charset="utf-8" />
        <script
          defer
          src="https://hits.madebypablo.app/beacon.js"
          data-site="asciifier.app"
        >
        </script>
        <meta
          name="viewport"
          content="width=device-width, initial-scale=1.0, viewport-fit=cover"
        />
        <title>ASCIIFIER • Text Art Machine</title>
        <meta
          name="description"
          content="Convert images and text into ASCII art with color effects, museum samples, and copy or download exports."
        />

        {/* PWA & iOS App Meta Tags */}
        <meta name="application-name" content="Asciifier" />
        <meta name="apple-mobile-web-app-title" content="Asciifier" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta
          name="apple-mobile-web-app-status-bar-style"
          content="black-translucent"
        />
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="theme-color" content="#FF69B4" />

        {/* Open Graph */}
        <meta property="og:title" content="ASCIIFIER • Pics to Text Art" />
        <meta
          property="og:description"
          content="Convert images and text into ASCII art with color effects, museum samples, and clean exports."
        />
        <meta property="og:type" content="website" />
        <meta property="og:url" content="https://asciifier.app/" />
        <meta
          property="og:image"
          content="https://asciifier.app/og-card.png"
        />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta
          property="og:image:alt"
          content="The ASCIIFIER machine — ASCIIFIER in dotted pink-gradient figlet on a black CRT screen"
        />

        {/* Twitter Card */}
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="ASCIIFIER • Pics to Text Art" />
        <meta
          name="twitter:description"
          content="Convert images and text into ASCII art with color effects, museum samples, and clean exports."
        />
        <meta
          name="twitter:image"
          content="https://asciifier.app/og-card.png"
        />
        <meta
          name="twitter:image:alt"
          content="The ASCIIFIER machine — ASCIIFIER in dotted pink-gradient figlet on a black CRT screen"
        />

        {/* PWA Manifest */}
        <link rel="manifest" href="/manifest.json" />

        {/* iOS Icon Support */}
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />

        {/* Favicon */}
        <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
        <link rel="icon" type="image/x-icon" href="/favicon.ico" />

        {/* Styles */}
        <link rel="stylesheet" href={asset("/styles.css")} />

        {
          /* Analytics env vars — must be raw HTML: a JSX text child gets
            entity-escaped by Preact, which turns the JSON quotes into
            &quot; and breaks the script */
        }
        <script dangerouslySetInnerHTML={{ __html: analyticsEnvScript }} />
      </head>
      <body>
        <a
          href="#main-content"
          class="skip-link sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[10001] focus:rounded-xl focus:border-2 focus:border-[#fffef7] focus:bg-[#1e1714] focus:px-4 focus:py-2 focus:font-mono focus:text-sm focus:font-bold focus:text-[#fffef7] focus:shadow-brutal-sm"
        >
          Skip to content
        </a>
        <Component />

        {/* Toast notifications */}
        <ToastContainer />

        {/* Ko-fi donation modal */}
        <KofiModal
          kofiUsername="madebypablo"
          title="Support Free ASCII Magic ☕"
          description="Your support keeps this tool free, ad-free, and open for everyone!"
        />

        {/* About modal */}
        <AboutModal />

        {/* Service Worker Registration */}
        <script dangerouslySetInnerHTML={{ __html: serviceWorkerScript }} />
      </body>
    </html>
  );
}
