import assert from "node:assert/strict";
import test from "node:test";
import { COLORS } from "./content.ts";

const shine = (hex: string) => {
  const [r, g, b] = [1, 3, 5]
    .map((i) => Number.parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: string, b: string) => {
  const [high, low] = [shine(a), shine(b)].sort((x, y) => y - x);
  return (high + 0.05) / (low + 0.05);
};

test("topic labels are readable in both themes", () => {
  for (const [name, { light, dark }] of Object.entries(COLORS)) {
    for (const back of ["#ffffff", "#f5f6fa"]) assert.ok(contrast(light, back) >= 4.5, `${name} on ${back}`);
    for (const back of ["#0a0e20", "#19213f"]) assert.ok(contrast(dark, back) >= 4.5, `${name} on ${back}`);
  }
});
