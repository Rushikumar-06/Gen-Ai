import Image from "next/image";
import { COLORS } from "@/lib/content";
import { hash } from "@/lib/halftone";

const tones = Object.values(COLORS);

export function Avatar({
  name,
  src,
  size = 32,
}: {
  name: string;
  src?: string | null;
  size?: number;
}) {
  if (src)
    return (
      <Image
        src={src}
        alt=""
        width={size}
        height={size}
        className="shrink-0 rounded-full object-cover"
        style={{ width: size, height: size }}
      />
    );
  const { ground, dots, inverted } = tones[hash(name) % tones.length];
  const initials = name
    .split(/\s+/)
    .map((part) => [...part][0])
    .filter(Boolean);
  return (
    <span
      aria-hidden
      className="inline-flex shrink-0 items-center justify-center rounded-full font-bold uppercase"
      style={{ width: size, height: size, fontSize: size * 0.4, background: ground, color: inverted ? dots : "#ffffff" }}
    >
      {initials[0]}
      {initials.length > 1 && initials[initials.length - 1]}
    </span>
  );
}
