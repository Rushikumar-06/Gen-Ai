const LINES = 7;

export function strandPaths(index: number, count: number) {
  const height = count * 100;
  const total = count * LINES;
  const spread = Math.min(height * 0.72, 260);
  const end = index * 100 + 50;
  return Array.from({ length: LINES }, (_, line) => {
    const place = (index * LINES + line + 0.5) / total - 0.5;
    const start = height / 2 - place * spread;
    const lift = (line - (LINES - 1) / 2) * 7;
    return `M0 ${round(start)}C${38 + line * 2} ${round(start + lift)} ${44 + line * 2.5} ${round(end - lift)} 100 ${end}`;
  });
}

export function currentPaths(count = 16) {
  return Array.from({ length: count }, (_, line) => {
    const t = line / (count - 1) - 0.5;
    const at = (spread: number, shift: number) => round(100 + t * spread + shift);
    return `M0 ${at(150, 34)}C180 ${at(20, -46)} 300 ${at(190, 58)} 470 ${at(44, -18)}S760 ${at(210, 20)} 900 ${at(96, -40)}`;
  });
}

const round = (value: number) => Math.round(value * 10) / 10;
