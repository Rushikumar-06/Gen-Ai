import Image from "next/image";
import { ViewTransition } from "react";

export function Cover({
  src,
  alt = "",
  sizes,
  className = "",
  eager = false,
  drift = false,
  morph,
}: {
  src: string;
  alt?: string;
  sizes: string;
  className?: string;
  eager?: boolean;
  drift?: boolean;
  morph?: string;
}) {
  const frame = (
    <span className={`cover ${className}`}>
      <Image src={src} alt={alt} fill sizes={sizes} preload={eager} className={`${drift ? "drift" : "zoom"} object-cover`} />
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
