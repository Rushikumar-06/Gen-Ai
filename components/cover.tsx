import Image from "next/image";
import { ViewTransition } from "react";
import { colorOf } from "@/lib/content";

export function Cover({
  src,
  seed,
  color = "gray",
  alt = "",
  sizes,
  className = "",
  eager = false,
  morph,
}: {
  src: string | null;
  seed: string;
  color?: string;
  alt?: string;
  sizes: string;
  className?: string;
  eager?: boolean;
  morph?: string;
}) {
  const frame = (
    <span
      className={`relative block aspect-3/2 overflow-hidden rounded-lg bg-sunken ${className}`}
      style={src ? undefined : { background: colorOf(color).ground }}
    >
      {src ? (
        <Image src={src} alt={alt} fill sizes={sizes} preload={eager} className="zoom object-cover" />
      ) : (
        <img
          src={`/cover/${color}/${seed}`}
          alt=""
          width={960}
          height={640}
          loading={eager ? "eager" : "lazy"}
          className="zoom size-full object-contain"
        />
      )}
    </span>
  );
  return morph ? (
    <ViewTransition name={`cover-${morph}`} share="morph" default="none">
      {frame}
    </ViewTransition>
  ) : (
    frame
  );
}
