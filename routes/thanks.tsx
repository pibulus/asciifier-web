import { Head } from "$fresh/runtime.ts";
import ThanksPage from "../islands/ThanksPage.tsx";

export default function Thanks() {
  return (
    <>
      <Head>
        <title>Thanks • ASCIIFIER</title>
        <meta name="robots" content="noindex, nofollow" />
      </Head>
      <ThanksPage />
    </>
  );
}
