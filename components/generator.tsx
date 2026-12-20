"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { COLORS, type Color } from "@/lib/content";
import { halftone } from "@/lib/halftone";
import { Icon } from "./icon";

const CELL = 9;
const DURATION = 1700;
const TONES = Object.keys(COLORS) as Color[];

type Picture = { cols: number; rows: number; cells: Float32Array; stir: Float32Array; order: Float32Array };

export function Generator({ className = "" }: { className?: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const picture = useRef<Picture | null>(null);
  const frame = useRef(0);
  const started = useRef(0);
  const [tone, setTone] = useState<Color>("blue");
  const toneRef = useRef<Color>("blue");
  const seed = useRef(4);

  const run = useCallback(() => {
    cancelAnimationFrame(frame.current);
    const draw = (now: number) => {
      const element = canvas.current;
      const current = picture.current;
      const context = element?.getContext("2d");
      if (!element || !current || !context) return;
      const { ground, dots, inverted } = COLORS[toneRef.current];
      const { cols, rows, cells, stir, order } = current;
      const ratio = element.width / (cols * CELL);
      const progress = Math.min(1, (now - started.current) / DURATION);
      let moving = progress < 1;
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      context.fillStyle = ground;
      context.fillRect(0, 0, cols * CELL, rows * CELL);
      context.fillStyle = dots;
      context.beginPath();
      for (let i = 0; i < cells.length; i++) {
        const settled = Math.min(1, Math.max(0, progress * 1.7 - order[i] * 0.7));
        const eased = settled * settled * (3 - 2 * settled);
        stir[i] *= 0.93;
        if (stir[i] > 0.02) moving = true;
        else stir[i] = 0;
        const noise = Math.max(1 - eased, stir[i]);
        const target = cells[i] && (inverted ? 1.12 - cells[i] : cells[i]);
        const size = target * (1 - noise) + (noise && Math.random() * 0.62) * noise;
        if (size < 0.07) continue;
        const x = ((i % cols) + 0.5) * CELL;
        const y = (Math.floor(i / cols) + 0.5) * CELL;
        const radius = Math.min(1, size) * CELL * 0.49;
        context.moveTo(x + radius, y);
        context.arc(x, y, radius, 0, Math.PI * 2);
      }
      context.fill();
      if (moving) frame.current = requestAnimationFrame(draw);
    };
    frame.current = requestAnimationFrame(draw);
  }, []);

  const build = useCallback(
    (animate: boolean) => {
      const element = canvas.current;
      if (!element) return;
      const { width, height } = element.getBoundingClientRect();
      if (!width || !height) return;
      const cols = Math.round(width / CELL);
      const rows = Math.round(height / CELL);
      const ratio = Math.min(devicePixelRatio, 2);
      element.width = cols * CELL * ratio;
      element.height = rows * CELL * ratio;
      const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
      picture.current = {
        cols,
        rows,
        cells: halftone(seed.current, cols, rows),
        stir: new Float32Array(cols * rows),
        order: Float32Array.from({ length: cols * rows }, Math.random),
      };
      started.current = animate && !still ? performance.now() : -DURATION;
      run();
    },
    [run],
  );

  useEffect(() => {
    const element = canvas.current;
    if (!element) return;
    let first = true;
    const observer = new ResizeObserver(() => {
      build(first);
      first = false;
    });
    observer.observe(element);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame.current);
    };
  }, [build]);

  return (
    <div className={`relative overflow-hidden rounded-xl ${className}`} style={{ background: COLORS[tone].ground }}>
      <canvas
        ref={canvas}
        aria-hidden
        className="absolute inset-0 size-full"
        onPointerMove={(event) => {
          const current = picture.current;
          if (!current || event.pointerType !== "mouse") return;
          if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
          const box = event.currentTarget.getBoundingClientRect();
          const col = ((event.clientX - box.left) / box.width) * current.cols;
          const row = ((event.clientY - box.top) / box.height) * current.rows;
          for (let y = Math.max(0, Math.floor(row - 5)); y < Math.min(current.rows, row + 5); y++)
            for (let x = Math.max(0, Math.floor(col - 5)); x < Math.min(current.cols, col + 5); x++) {
              const near = 1 - Math.hypot(x + 0.5 - col, y + 0.5 - row) / 5;
              const i = y * current.cols + x;
              if (near > 0) current.stir[i] = Math.max(current.stir[i], Math.min(1, near * 1.6));
            }
          run();
        }}
      />
      <button
        type="button"
        className="absolute bottom-3 left-3 inline-flex min-h-11 items-center gap-2 rounded-lg bg-bg px-4 font-semibold text-ink transition-transform active:scale-95"
        onClick={() => {
          seed.current = Math.floor(Math.random() * 1e9);
          const next = TONES[(TONES.indexOf(toneRef.current) + 1) % TONES.length];
          toneRef.current = next;
          setTone(next);
          build(true);
        }}
      >
        <Icon name="refresh" />
        Generate another
      </button>
    </div>
  );
}
