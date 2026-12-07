import type { Theme } from "@/components/card/types";

/** The colours each colourway's ribbons run through, as red, green, blue. */
export const INKS: Record<Theme, number[][]> = {
  violet: [[124, 92, 255], [80, 220, 230], [255, 90, 120], [190, 230, 70]],
  pink: [[255, 110, 180], [255, 190, 70], [130, 100, 255], [90, 220, 210]],
  lime: [[200, 235, 60], [60, 200, 160], [120, 100, 255], [255, 120, 150]],
  sky: [[90, 150, 255], [120, 240, 220], [255, 120, 170], [150, 110, 255]],
  sun: [[255, 180, 40], [255, 80, 80], [120, 110, 255], [90, 220, 190]],
};

/** The foil on a card's stub: the colourway's inks, lifted towards white, ending where they began. */
export function foilStops(theme: Theme): string[] {
  const stops = INKS[theme].map((ink) => `rgb(${ink.map((c) => Math.round(c + (255 - c) * 0.35)).join(",")})`);
  return [...stops, stops[0]];
}
