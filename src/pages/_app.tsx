import "@fontsource-variable/fraunces/full.css";
import "@fontsource/courier-prime/400.css";
import "@fontsource/courier-prime/700.css";
import "@fontsource-variable/bricolage-grotesque/standard.css";
import "@/styles/globals.css";
import "@/styles/card.css";
import type { AppProps } from "next/app";

export default function App({ Component, pageProps }: AppProps) {
  return <Component {...pageProps} />;
}
