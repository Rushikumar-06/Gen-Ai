import Image from "next/image";
import { ViewTransition } from "react";

export function Cover({
  src,
  alt = "",
  sizes,
  className = "",
  eager = false,
  morph,
}: {
  src: string;
  alt?: string;
  sizes: string;
  className?: string;
  eager?: boolean;
  morph?: string;
}) {
  const frame = (
    <span className={`cover ${className}`}>
      <Image src={src} alt={alt} fill sizes={sizes} preload={eager} className="zoom object-cover" />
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
