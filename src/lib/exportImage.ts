import { domToBlob } from "modern-screenshot";

/**
 * Shapes take their colours from the theme through fill="var(--...)" attributes, which
 * are lost when a card is copied for export. Swap in the real colours, export, then put
 * the variables back so the theme switcher keeps working.
 */
async function withRealColours<T>(node: HTMLElement, run: () => Promise<T>): Promise<T> {
  const swapped: [Element, string, string][] = [];
  node.querySelectorAll("svg, svg *").forEach((el) => {
    for (const attr of ["fill", "stroke", "stop-color", "flood-color"]) {
      const value = el.getAttribute(attr);
      if (value && value.includes("var(")) {
        const real = getComputedStyle(el).getPropertyValue(attr);
        if (real) {
          swapped.push([el, attr, value]);
          el.setAttribute(attr, real);
        }
      }
    }
  });
  try {
    return await run();
  } finally {
    swapped.forEach(([el, attr, value]) => el.setAttribute(attr, value));
  }
}

/** Turns a fixed-size element into a PNG at exactly that size. */
export async function elementToPng(node: HTMLElement, width: number, height: number): Promise<Blob> {
  // Safari paints a copied card before the pictures inside it have decoded, so its first draws
  // come out with the photo and the backdrop missing. Make sure every picture has decoded, give
  // each draw time to settle, and draw more than once; the last one is kept.
  const agent = navigator.userAgent;
  const webkit = /AppleWebKit/.test(agent) && !/Chrome|Chromium|Edg|Android/.test(agent);
  await Promise.all(
    Array.from(node.querySelectorAll("img")).map((img) => (img.decode ? img.decode().catch(() => undefined) : undefined))
  );
  const draw = () =>
    domToBlob(node, {
      width,
      height,
      scale: 1,
      type: "image/png",
      style: { transform: "none", left: "0", top: "0" },
      drawImageInterval: webkit ? 250 : 100,
    });
  const blob = await withRealColours(node, async () => {
    let last = await draw();
    for (let pass = 1; pass < (webkit ? 3 : 1); pass++) last = await draw();
    return last;
  });
  if (!blob) throw new Error("Could not make the image.");
  return blob;
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.download = filename;
  link.href = url;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
