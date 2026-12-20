"use client";

import { useEffect, useRef } from "react";
import { RIBBON_SHADER, RIBBON_START } from "@/lib/ribbon";

const WIDE = "(min-width: 64rem)";

function start(canvas: HTMLCanvasElement, onFirstFrame: () => void) {
  const gl = canvas.getContext("webgl", { antialias: false, failIfMajorPerformanceCaveat: true });
  if (!gl) return;
  const program = gl.createProgram();
  const sources = [
    [gl.VERTEX_SHADER, "attribute vec2 spot;void main(){gl_Position=vec4(spot,0.,1.);}"],
    [gl.FRAGMENT_SHADER, RIBBON_SHADER],
  ] as const;
  for (const [type, source] of sources) {
    const shader = gl.createShader(type);
    if (!shader) return;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const spot = gl.getAttribLocation(program, "spot");
  gl.enableVertexAttribArray(spot);
  gl.vertexAttribPointer(spot, 2, gl.FLOAT, false, 0, 0);
  const size = gl.getUniformLocation(program, "size");
  const time = gl.getUniformLocation(program, "time");
  const strip = gl.getUniformLocation(program, "strip");

  let frame = 0;
  let last = 0;
  let elapsed = 0;
  let drawn = false;
  const draw = (now: number) => {
    frame = requestAnimationFrame(draw);
    if (now - last < 30) return;
    elapsed += Math.min(now - last, 50);
    last = now;
    const scale = Math.min(devicePixelRatio, 1.5);
    const width = Math.round(canvas.clientWidth * scale);
    const height = Math.round(canvas.clientHeight * scale);
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
      gl.viewport(0, 0, width, height);
    }
    gl.uniform2f(size, width, height);
    gl.uniform1f(time, RIBBON_START + elapsed / 1000);
    gl.uniform1f(strip, matchMedia(WIDE).matches ? 0 : 1);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (!drawn) onFirstFrame();
    drawn = true;
  };
  const watcher = new IntersectionObserver(([{ isIntersecting }]) => {
    cancelAnimationFrame(frame);
    if (isIntersecting) frame = requestAnimationFrame(draw);
  });
  watcher.observe(canvas);
  return () => {
    watcher.disconnect();
    cancelAnimationFrame(frame);
  };
}

export function Ribbon() {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const calm = matchMedia("(prefers-reduced-motion: reduce)");
    let stop: (() => void) | undefined;
    const update = () => {
      stop?.();
      stop = undefined;
      delete box.current?.dataset.live;
      if (!calm.matches && canvas.current)
        stop = start(canvas.current, () => {
          if (box.current) box.current.dataset.live = "";
        });
    };
    const timer = setTimeout(update, 600);
    calm.addEventListener("change", update);
    return () => {
      clearTimeout(timer);
      calm.removeEventListener("change", update);
      stop?.();
    };
  }, []);

  return (
    <div ref={box} aria-hidden className="ribbon">
      <picture>
        <source media={WIDE} srcSet="/ribbon.webp" />
        <img src="/ribbon-strip.webp" alt="" />
      </picture>
      <canvas ref={canvas} />
    </div>
  );
}
