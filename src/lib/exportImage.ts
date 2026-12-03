import { domToBlob, type Options } from "modern-screenshot";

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

const toBitmap = async (blob: Blob): Promise<CanvasImageSource> => {
  if (typeof createImageBitmap === "function") return createImageBitmap(blob);
  const url = URL.createObjectURL(blob);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    return img;
  } finally {
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  }
};

/**
 * Turns a fixed-size element into a PNG at exactly that size.
 *
 * A part marked `data-float` (the tilted card) is drawn on its own, flat, and then placed on the
 * rest with the canvas doing the turning. Browsers that copy a rotated element in tiles leave
 * hairlines across it; a flat copy has none.
 */
export async function elementToPng(node: HTMLElement, width: number, height: number): Promise<Blob> {
  // Safari paints a copied card before the pictures inside it have decoded, so its first draws
  // come out with the photo and the backdrop missing. Make sure every picture has decoded, give
  // each draw time to settle, and draw more than once; the last one is kept.
  const agent = navigator.userAgent;
  const webkit = /AppleWebKit/.test(agent) && !/Chrome|Chromium|Edg|Android/.test(agent);
  await Promise.all(
    Array.from(node.querySelectorAll("img")).map((img) => (img.decode ? img.decode().catch(() => undefined) : undefined))
  );
  const draw = async (target: HTMLElement, options: Options) => {
    let last: Blob | null = null;
    for (let pass = 0; pass < (webkit ? 3 : 1); pass++)
      last = await domToBlob(target, { scale: 1, type: "image/png", drawImageInterval: webkit ? 250 : 100, ...options });
    return last;
  };
  const flat = { transform: "none", left: "0", top: "0" };

  const float = node.querySelector<HTMLElement>("[data-float]");
  const blob = await withRealColours(node, async () => {
    if (!float) return draw(node, { width, height, style: flat });

    const style = getComputedStyle(float);
    const turn = new DOMMatrixReadOnly(style.transform === "none" ? undefined : style.transform);
    const [ox, oy] = style.transformOrigin.split(" ").map(parseFloat);
    const box = { left: float.offsetLeft, top: float.offsetTop, width: float.offsetWidth, height: float.offsetHeight };
    const radius = parseFloat(style.borderTopLeftRadius) || 0;

    const behind = await draw(node, { width, height, style: flat, filter: (el: Node) => el !== float });
    const card = await draw(float, { width: box.width, height: box.height, style: { ...flat, boxShadow: "none" } });
    if (!behind || !card) return null;

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d")!;
    ctx.drawImage(await toBitmap(behind), 0, 0, width, height);
    ctx.translate(box.left + ox, box.top + oy);
    ctx.transform(turn.a, turn.b, turn.c, turn.d, turn.e, turn.f);
    ctx.translate(-ox, -oy);
    // the card's shadow, cast by a plain shape the same size
    ctx.fillStyle = "#0d0d11";
    for (const [blur, drop, alpha] of [[100, 50, 0.6], [24, 10, 0.4]]) {
      ctx.shadowColor = `rgba(0, 0, 0, ${alpha})`;
      ctx.shadowBlur = blur;
      ctx.shadowOffsetY = drop;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(4, 4, box.width - 8, box.height - 8, radius);
      else ctx.rect(radius, radius, box.width - radius * 2, box.height - radius * 2);
      ctx.fill();
    }
    ctx.shadowColor = "transparent";
    ctx.drawImage(await toBitmap(card), 0, 0, box.width, box.height);
    return new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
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
