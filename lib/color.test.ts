import assert from "node:assert/strict";
import test from "node:test";
import { COLORS } from "./content.ts";

const light = (hex: string) => {
  const [r, g, b] = [1, 3, 5]
    .map((i) => Number.parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: string, b: string) => {
  const [high, low] = [light(a), light(b)].sort((x, y) => y - x);
  return (high + 0.05) / (low + 0.05);
};

test("topic names are readable on every topic color", () => {
  for (const [name, { ground, deep, on }] of Object.entries(COLORS))
    for (const back of [ground, deep]) assert.ok(contrast(on, back) >= 4.5, `${name} ${back} ${contrast(on, back)}`);
});
