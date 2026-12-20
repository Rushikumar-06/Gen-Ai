type Vec = [number, number, number];
type Distance = (x: number, y: number, z: number) => number;

export function hash(text: string) {
  let value = 2166136261;
  for (let i = 0; i < text.length; i++) value = Math.imul(value ^ text.charCodeAt(i), 16777619);
  return value >>> 0;
}

function random(seed: number) {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const blend = (a: number, b: number, k: number) => {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
};

const SHAPES: ((next: () => number) => Distance)[] = [
  (next) => {
    const tube = 0.17 + next() * 0.14;
    return (x, y, z) => Math.hypot(Math.hypot(x, y) - 0.87 + tube, z) - tube;
  },
  () => (x, y, z) => {
    const a = Math.abs(x) - 0.5;
    const b = Math.abs(y) - 0.5;
    const c = Math.abs(z) - 0.5;
    return (
      Math.hypot(Math.max(a, 0), Math.max(b, 0), Math.max(c, 0)) + Math.min(Math.max(a, b, c), 0) - 0.08
    );
  },
  (next) => {
    const k = 3.6 + next() * 4;
    const shift = next() * 3;
    const wall = 0.4 / k;
    return (x, y, z) => {
      const [a, b, c] = [x * k + shift, y * k, z * k + shift];
      const waves = Math.sin(a) * Math.cos(b) + Math.sin(b) * Math.cos(c) + Math.sin(c) * Math.cos(a);
      return Math.max(Math.hypot(x, y, z) - 0.88, Math.abs(waves) / k - wall) * 0.8;
    };
  },
  () => (x, y, z) =>
    Math.min(
      Math.hypot(Math.hypot(x + 0.34, y) - 0.46, z) - 0.15,
      Math.hypot(Math.hypot(x - 0.34, z) - 0.46, y) - 0.15,
    ),
  () => (x, y, z) => {
    let nearest = 9;
    for (let level = -2; level <= 2; level++) {
      const across = Math.hypot(x, z) - (0.78 - Math.abs(level) * 0.17);
      const along = Math.abs(y - level * 0.31) - 0.07;
      const d = Math.min(Math.max(across, along), 0) + Math.hypot(Math.max(across, 0), Math.max(along, 0)) - 0.03;
      nearest = Math.min(nearest, d);
    }
    return nearest;
  },
  () => (x, y, z) => {
    const arm = (a: number, b: number, c: number) =>
      Math.min(Math.hypot(a - Math.max(-0.62, Math.min(0.62, a)), b, c) - 0.12, Math.hypot(Math.abs(a) - 0.68, b, c) - 0.23);
    return blend(blend(arm(x, y, z), arm(y, x, z), 0.16), arm(z, x, y), 0.16);
  },
];

const LIGHT: Vec = [-0.48, -0.62, -0.62];

export function halftone(seed: number, cols: number, rows: number) {
  const next = random(seed);
  const shape = SHAPES[Math.floor(next() * SHAPES.length)];
  const distance = shape(next);
  const angle = () => (next() * 0.6 + 0.3) * (next() < 0.5 ? -1 : 1);
  const turn = angle();
  const tilt = angle();
  const [st, ct, si, ci] = [Math.sin(turn), Math.cos(turn), Math.sin(tilt), Math.cos(tilt)];
  const at: Distance = (x, y, z) => {
    const a = x * ct + z * st;
    const b = z * ct - x * st;
    return distance(a, y * ci - b * si, y * si + b * ci);
  };

  const cells = new Float32Array(cols * rows);
  const scale = 1.95 / Math.min(cols, rows);
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const x = (col + 0.5 - cols / 2) * scale;
      const y = (row + 0.5 - rows / 2) * scale;
      let z = -1.6;
      for (let step = 0; step < 64 && z < 1.6; step++) {
        const d = at(x, y, z);
        if (d < 0.004) break;
        z += d * 0.9;
      }
      if (z >= 1.6) continue;
      const e = 0.01;
      const nx = at(x + e, y, z) - at(x - e, y, z);
      const ny = at(x, y + e, z) - at(x, y - e, z);
      const nz = at(x, y, z + e) - at(x, y, z - e);
      const length = Math.hypot(nx, ny, nz) || 1;
      const light = (nx * LIGHT[0] + ny * LIGHT[1] + nz * LIGHT[2]) / length;
      cells[row * cols + col] = Math.min(1, 0.16 + Math.max(0, light) * 0.84);
    }
  }
  return cells;
}

const LEVELS = 6;

export function halftonePaths(cells: Float32Array, cols: number, inverted: boolean) {
  const paths = Array.from({ length: LEVELS }, () => "");
  cells.forEach((light, i) => {
    if (!light) return;
    const level = Math.round((inverted ? 1.12 - light : light) * LEVELS);
    if (level < 1) return;
    paths[Math.min(level, LEVELS) - 1] += `M${i % cols} ${Math.floor(i / cols)}h0`;
  });
  return paths
    .map((d, i) => ({ d, width: Number((((i + 1) / LEVELS) * 0.98).toFixed(2)) }))
    .filter(({ d }) => d);
}
