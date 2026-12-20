import Image from "next/image";

export function Avatar({ name, src, size = 32 }: { name: string; src?: string | null; size?: number }) {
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
      className="inline-flex shrink-0 items-center justify-center rounded-full bg-accent-soft font-semibold text-accent uppercase"
      style={{ width: size, height: size, fontSize: size * 0.38 }}
    >
      {initials[0]}
      {initials.length > 1 && initials[initials.length - 1]}
    </span>
  );
}
