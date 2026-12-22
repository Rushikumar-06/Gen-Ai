import Image from "next/image";
import { strandOf } from "@/lib/content";

export function Avatar({
  name,
  src,
  color,
  size = 32,
}: {
  name: string;
  src?: string | null;
  color?: string | null;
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
  const initials = name
    .split(/\s+/)
    .map((part) => [...part][0])
    .filter(Boolean);
  return (
    <span
      aria-hidden
      className="avatar"
      style={{
        width: size,
        height: size,
        fontSize: size * 0.36,
        ...(color && ({ "--strand": strandOf(color) } as React.CSSProperties)),
      }}
    >
      {initials[0]}
      {initials.length > 1 && initials[initials.length - 1]}
    </span>
  );
}
