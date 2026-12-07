// deno-lint-ignore-file react-no-danger
import { Head } from "$fresh/runtime.ts";
import { useSignal } from "@preact/signals";
import TabSwitcher from "../islands/TabSwitcher.tsx";
import TabsIsland from "../islands/TabsIsland.tsx";
import ThemeIsland from "../islands/ThemeIsland.tsx";
import { KofiButton } from "../islands/KofiModal.tsx";
import { AboutLink } from "../islands/AboutModal.tsx";
import { WelcomeModal } from "../islands/WelcomeModal.tsx";
import WelcomeChecker from "../islands/WelcomeChecker.tsx";
import { HistoryLink, HistoryModal } from "../islands/HistoryModal.tsx";

const WEB_APP_JSON_LD = JSON.stringify({
  "@context": "https://schema.org",
  "@type": "WebApplication",
  name: "ASCIIFIER",
  url: "https://asciifier.app/",
  description:
    "Convert images and text into ASCII art with color effects, museum samples, and copy or download exports.",
  applicationCategory: "MultimediaApplication",
  operatingSystem: "Any",
  offers: {
    "@type": "Offer",
    price: "0",
    priceCurrency: "USD",
  },
  creator: {
    "@type": "Person",
    name: "Pablo Alvarado",
    url: "https://pibul.us",
  },
}).replaceAll("<", "\\u003c");

export default function Home() {
  const activeTab = useSignal("image");

  return (
    <>
      <Head>
        <link rel="canonical" href="https://asciifier.app/" />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: WEB_APP_JSON_LD }}
        />
      </Head>
      <div
        class="min-h-[100dvh] flex flex-col"
        style="background: var(--color-base-gradient, var(--color-base, #FAF9F6))"
      >
        {/* Check if first visit and show welcome */}
        <WelcomeChecker />

        {/* First-visit welcome modal */}
        <WelcomeModal />

        {/* About modal itself is mounted globally in _app.tsx */}
        {/* History/Lore modal (opened by footer link) */}
        <HistoryModal />
        {/* Floating Theme Button */}
        {/* z-40 keeps the theme chip below z-50 modal backdrops */}
        <div class="fixed top-4 right-4 z-40">
          <ThemeIsland />
        </div>

        {/* Header */}
        <header
          class="border-b-4 relative flex-shrink-0"
          style="border-color: var(--color-border, #0A0A0A); background-color: var(--color-secondary, #FFE5B4)"
        >
          <div class="max-w-6xl mx-auto px-4 py-4 sm:py-6">
            <div class="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 sm:gap-8">
              <div class="flex-1">
                <a href="/" class="group">
                  <h1 class="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-bold flex items-baseline gap-3 cursor-pointer">
                    <span
                      class="tracking-tight"
                      style="color: var(--color-text, #0A0A0A)"
                    >
                      ASCIIFIER
                    </span>
                  </h1>
                </a>
                <p
                  class="mt-0.5 sm:mt-2 text-xs sm:text-sm md:text-lg lg:text-xl font-mono font-bold"
                  style="color: var(--color-accent, #FF69B4)"
                >
                  Turn ANYTHING into text art
                </p>
              </div>
              <TabSwitcher activeTab={activeTab} />
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main
          id="main-content"
          class="flex-1 w-full px-4 py-6 md:py-8 flex items-center justify-center overflow-auto house-scrollbar"
        >
          <div class="max-w-5xl w-full">
            <TabsIsland activeTab={activeTab} />
          </div>
        </main>

        {/* Footer */}
        <footer
          class="border-t-4 py-6 flex-shrink-0"
          style="border-color: var(--color-border, #0A0A0A); background-color: var(--color-secondary, #FFE5B4)"
        >
          <div class="max-w-4xl mx-auto px-4">
            <div class="flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-4">
              <AboutLink label="Made by Pablo 🎸" />
              <HistoryLink label="📜 ASCII Lore & History" />
              <KofiButton size="sm" label="☕ Support" />
            </div>
          </div>
        </footer>
      </div>
    </>
  );
}
