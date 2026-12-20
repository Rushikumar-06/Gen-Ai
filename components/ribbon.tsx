"use client";

import { useEffect, useRef } from "react";
import { RIBBON_SHADER, RIBBON_START } from "@/lib/ribbon";
import { gsap, MOVING, ScrollTrigger, useGSAP } from "./motion";

const WIDE = "(min-width: 64rem)";

function start(canvas: HTMLCanvasElement, show: (live: boolean) => void) {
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
  const touch = gl.getUniformLocation(program, "touch");

  const hand = { x: 0.5, y: 0.5, force: 0 };
  const pace = { value: 1 };
  const glide = { duration: 1.1, ease: "power3.out" };
  const toX = gsap.quickTo(hand, "x", glide);
  const toY = gsap.quickTo(hand, "y", glide);
  const toForce = gsap.quickTo(hand, "force", glide);
  const onMove = (event: PointerEvent) => {
    if (event.pointerType !== "mouse") return;
    const { left, top, width, height } = canvas.getBoundingClientRect();
    toX((event.clientX - left) / width);
    toY(1 - (event.clientY - top) / height);
    toForce(1);
  };
  const onLeave = () => toForce(0);
  const hero = canvas.closest<HTMLElement>(".hero");
  hero?.addEventListener("pointermove", onMove, { passive: true });
  hero?.addEventListener("pointerleave", onLeave);
  const stream = ScrollTrigger.create({
    trigger: hero,
    start: "top top",
    end: "bottom top",
    onUpdate: (self) => {
      pace.value = Math.max(pace.value, 1 + Math.min(Math.abs(self.getVelocity()) / 250, 8));
      gsap.to(pace, { value: 1, duration: 1.6, ease: "power2.out", overwrite: true });
    },
  });

  let frame = 0;
  let last = 0;
  let elapsed = 0;
  let slow = 0;
  let drawn = false;
  const draw = (now: number) => {
    frame = requestAnimationFrame(draw);
    if (now - last < (hand.force > 0.01 || pace.value > 1.05 ? 12 : 30)) return;
    slow = now - last > 150 ? slow + 1 : 0;
    if (slow > 3) {
      stop();
      return show(false);
    }
    elapsed += Math.min(now - last, 50) * pace.value;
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
    gl.uniform3f(touch, hand.x, hand.y, hand.force);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (!drawn) show(true);
    drawn = true;
  };
  const watcher = new IntersectionObserver(([{ isIntersecting }]) => {
    cancelAnimationFrame(frame);
    if (isIntersecting) frame = requestAnimationFrame(draw);
  });
  watcher.observe(canvas);
  const stop = () => {
    watcher.disconnect();
    cancelAnimationFrame(frame);
    stream.kill();
    gsap.killTweensOf([hand, pace]);
    hero?.removeEventListener("pointermove", onMove);
    hero?.removeEventListener("pointerleave", onLeave);
  };
  return stop;
}

export function Ribbon() {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);

  useGSAP(
    () => {
      gsap.matchMedia().add(MOVING, () => {
        gsap.to("img, canvas", {
          yPercent: 22,
          ease: "none",
          scrollTrigger: { trigger: box.current, start: "top top", end: "bottom top", scrub: true },
        });
      }, box);
    },
    { scope: box },
  );

  useEffect(() => {
    const calm = matchMedia("(prefers-reduced-motion: reduce)");
    let stop: (() => void) | undefined;
    const update = () => {
      stop?.();
      stop = undefined;
      delete box.current?.dataset.live;
      if (!calm.matches && canvas.current)
        stop = start(canvas.current, (live) => {
          if (live && box.current) box.current.dataset.live = "";
          else delete box.current?.dataset.live;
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
