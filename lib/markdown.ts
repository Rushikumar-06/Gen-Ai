import { slugify } from "./rules.ts";

const plain = (text: string) =>
  text
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/[*_`~]/g, "")
    .replace(/\s+#+\s*$/, "")
    .trim();

export const headingId = (text: string) => slugify(plain(text)) || "section";

export function outline(markdown: string) {
  const headings: { id: string; text: string }[] = [];
  let fence = "";
  for (const line of markdown.split("\n")) {
    const mark = /^\s{0,3}(`{3,}|~{3,})/.exec(line)?.[1];
    if (mark && !fence) fence = mark;
    else if (mark && mark[0] === fence[0] && mark.length >= fence.length) fence = "";
    if (fence || mark) continue;
    const text = /^##?\s+(.+)$/.exec(line)?.[1];
    if (text) headings.push({ id: headingId(text), text: plain(text) });
  }
  return headings;
}
