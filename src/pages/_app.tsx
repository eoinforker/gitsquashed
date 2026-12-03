import "@/styles/fonts.css";
import "@/styles/globals.css";
import "@/styles/card.css";
import type { AppProps } from "next/app";

// Licensed typefaces are only asked for when their files were there at build time.
// eslint-disable-next-line @typescript-eslint/no-require-imports
if (process.env.NEXT_PUBLIC_LICENSED_FONTS === "1") require("@/styles/licensed.css");

export default function App({ Component, pageProps }: AppProps) {
  return <Component {...pageProps} />;
}
