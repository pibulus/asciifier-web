// deno-lint-ignore-file react-no-danger
import { Head } from "$fresh/runtime.ts";
import AsciifierTerminal from "../islands/AsciifierTerminal.tsx";
import { HistoryModal } from "../islands/HistoryModal.tsx";

const WEB_APP_JSON_LD = JSON.stringify({
  "@context": "https://schema.org",
  "@type": "WebApplication",
  name: "ASCIIFIER",
  url: "https://asciifier.app/",
  description:
    "Quick, free, nostalgic CRT terminal for converting photos, live webcam video, and FIGlet/ANSI banners into glorious text art.",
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
  return (
    <>
      <Head>
        <link rel="canonical" href="https://asciifier.app/" />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: WEB_APP_JSON_LD }}
        />
      </Head>

      {/* Single cohesive CRT Terminal Panel */}
      <AsciifierTerminal />

      {/* History/Lore modal (opened from in-terminal [lore] link or ⌘K palette) */}
      <HistoryModal />
    </>
  );
}
