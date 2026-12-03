import { useEffect, useRef } from "react";

type Engine = { start: () => Engine; destroy: () => void; set: (options: object) => void };
declare global {
  interface Window {
    AsciiLife?: new (el: HTMLElement, options: object) => Engine;
  }
}

let loading: Promise<void> | null = null;
/** Loads the creature engine once, the first time something needs it. */
function load(): Promise<void> {
  if (window.AsciiLife) return Promise.resolve();
  if (!loading)
    loading = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "/vendor/ascii-life.js";
      script.onload = () => resolve();
      script.onerror = () => reject(new Error("Could not load the creatures."));
      document.head.appendChild(script);
    });
  return loading;
}

export type Creature = "butterfly" | "koi" | "jellyfish" | "dragonfly" | "frog";
export const CREATURES: Creature[] = ["butterfly", "koi", "jellyfish", "dragonfly", "frog"];

/** Living creatures drawn in characters, filling whatever box this sits in. */
export default function AsciiLife({ scene, options }: { scene: Creature; options?: object }) {
  const ref = useRef<HTMLDivElement>(null);
  const settings = JSON.stringify(options ?? {});
  useEffect(() => {
    let engine: Engine | null = null;
    let cancelled = false;
    load()
      .then(() => {
        if (cancelled || !ref.current || !window.AsciiLife) return;
        engine = new window.AsciiLife(ref.current, { scene, ...JSON.parse(settings) }).start();
      })
      .catch(() => {
        /* the page works without them */
      });
    return () => {
      cancelled = true;
      engine?.destroy();
    };
  }, [scene, settings]);
  return <div ref={ref} style={{ position: "absolute", inset: 0 }} />;
}
