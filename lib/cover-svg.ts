import { colorOf } from "./content";
import { halftone, halftonePaths, hash } from "./halftone";

const COLS = 48;
const ROWS = 32;

export function coverSvg(color: string, seed: string) {
  const { ground, dots, inverted } = colorOf(color);
  const paths = halftonePaths(halftone(hash(seed), COLS, ROWS), COLS, inverted)
    .map(({ d, width }) => `<path d="${d}" stroke-width="${width}"/>`)
    .join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-0.5 -0.5 ${COLS} ${ROWS}" width="960" height="640"><path fill="${ground}" d="M-1-1h${COLS + 2}v${ROWS + 2}H-1z"/><g stroke="${dots}" stroke-linecap="round">${paths}</g></svg>`;
}
