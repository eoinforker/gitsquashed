import { deflateSync } from "node:zlib";

const CRC = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});

function chunk(type: string, data: Uint8Array): Buffer {
  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
  let crc = 0xffffffff;
  for (let i = 0; i < body.length; i++) crc = CRC[(crc ^ body[i]) & 0xff] ^ (crc >>> 8);
  const out = Buffer.alloc(body.length + 8);
  out.writeUInt32BE(data.length, 0);
  body.copy(out, 4);
  out.writeUInt32BE((crc ^ 0xffffffff) >>> 0, body.length + 4);
  return out;
}

/** Rows of red, green and blue as a PNG. Each row is stored as its change from the one above. */
function png(rgb: Uint8Array, w: number, h: number): Buffer {
  const row = w * 3;
  const raw = Buffer.alloc((row + 1) * h);
  for (let y = 0; y < h; y++) {
    raw[y * (row + 1)] = 2;
    for (let x = 0; x < row; x++) raw[y * (row + 1) + 1 + x] = rgb[y * row + x] - (y ? rgb[(y - 1) * row + x] : 0);
  }
  const head = Buffer.alloc(13);
  head.writeUInt32BE(w, 0);
  head.writeUInt32BE(h, 4);
  head.set([8, 2, 0, 0, 0], 8);
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", head),
    chunk("IDAT", deflateSync(raw, { level: 9 })),
    chunk("IEND", new Uint8Array(0)),
  ]);
}

/**
 * A repository's year as ribbons, for places with no canvas: the same painting as the stamps on
 * the card (see paintField in Stamp.tsx), without its grain, as a PNG data URL. It paints only the
 * middle of the field, which is the part a stamp that holds still shows.
 */
export function paintStill(weeks: number[], inks: number[][], seed: number, w = 104, h = 136): string {
  const top = Math.max(1, ...weeks);
  const soft = weeks.map((_, i) => {
    let sum = 0;
    let weight = 0;
    for (let d = -4; d <= 4; d++) {
      const k = Math.exp(-(d * d) / 6);
      sum += ((weeks[i + d] ?? 0) / top) * k;
      weight += k;
    }
    return sum / weight;
  });
  const sample = (t: number) => {
    const x = Math.max(0, Math.min(soft.length - 1.001, t * (soft.length - 1)));
    const x0 = Math.floor(x);
    return soft[x0] * (1 - (x - x0)) + soft[x0 + 1] * (x - x0);
  };
  const smooth = (t: number) => t * t * (3 - 2 * t);
  const a = (seed % 7) * 0.9;
  const base = [17, 16, 21];
  // the field is drawn 140% the size of the stamp's window, so the window sees its middle
  const from = 0.2 / 1.4;
  const span = 1 / 1.4;
  const rgb = new Uint8Array(w * h * 3);
  for (let py = 0; py < h; py++)
    for (let px = 0; px < w; px++) {
      const u = from + (px / w) * span;
      const v = from + (py / h) * span;
      const bend = v + 0.16 * Math.sin(u * 5.3 + a) + 0.07 * Math.sin(u * 11 - v * 4 + a * 2);
      const level = sample(1 - bend) * 0.9 + 0.32 * Math.sin(u * 2.6 + v * 3.4 + a) + 0.22 * Math.sin(v * 5.2 - u * 1.4 + a * 1.7) + 0.6;
      const lit = Math.pow(0.5 + 0.5 * Math.cos(6.2832 * (level * 1.15)), 1.3);
      const turn = ((((level * 3.2) % 1) + 1) % 1) * inks.length;
      const one = inks[Math.floor(turn) % inks.length];
      const two = inks[(Math.floor(turn) + 1) % inks.length];
      const mix = smooth(turn - Math.floor(turn));
      for (let c = 0; c < 3; c++) rgb[(py * w + px) * 3 + c] = Math.round(base[c] + (one[c] * (1 - mix) + two[c] * mix - base[c]) * lit);
    }
  return `data:image/png;base64,${png(rgb, w, h).toString("base64")}`;
}
