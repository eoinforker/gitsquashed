import { toBlob } from "html-to-image";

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
  // Safari draws the copy before the pictures inside it have decoded, so its first passes come
  // out with the photo and the backdrop missing. Drawing again fixes it; the last pass is kept.
  const agent = navigator.userAgent;
  const webkit = /AppleWebKit/.test(agent) && !/Chrome|Chromium|Edg|Android/.test(agent);
  const passes = webkit ? 4 : 1;
  const blob = await withRealColours(node, async () => {
    let last: Blob | null = null;
    for (let pass = 0; pass < passes; pass++)
      last = await toBlob(node, { width, height, pixelRatio: 1, style: { transform: "none", left: "0", top: "0" } });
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
