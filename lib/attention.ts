export function hash(text: string) {
  let value = 2166136261;
  for (let i = 0; i < text.length; i++) value = Math.imul(value ^ text.charCodeAt(i), 16777619);
  return value >>> 0;
}

export function links(words: string[], from: number, reachable: (to: number) => boolean = () => true) {
  return words
    .map((word, to) => ({
      to,
      weight: (0.25 + (hash(`${words[from]}>${word}`) % 1000) / 1333) * (word.length > 3 ? 1 : 0.5),
    }))
    .filter(({ to }) => to !== from && reachable(to))
    .sort((a, b) => b.weight - a.weight)
    .slice(0, 4);
}
