import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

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

test("text colors are readable in both themes", () => {
  const css = readFileSync(new URL("../app/globals.css", import.meta.url), "utf8");
  const token = (name: string) => {
    const [, light, dark] = css.match(new RegExp(`--${name}: light-dark\\((#\\w{6}), (#\\w{6})\\)`)) ?? [];
    assert.ok(light && dark, `--${name} is missing`);
    return [light, dark];
  };
  for (const name of ["ink", "muted", "accent", "hot", "good", "danger"])
    for (const back of ["bg", "sunken"])
      token(name).forEach((text, i) => assert.ok(contrast(text, token(back)[i]) >= 4.5, `${name} on ${back}, theme ${i}`));
});
