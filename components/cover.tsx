import Image from "next/image";
import { ViewTransition } from "react";
import { colorOf } from "@/lib/content";
import { Icon, type IconName } from "./icon";

export const paint = (color: string) => {
  const { ground, deep, on } = colorOf(color);
  return { "--ground": ground, "--deep": deep, "--on": on } as React.CSSProperties;
};

export function Cover({
  src,
  color,
  icon,
  label,
  alt = "",
  sizes,
  className = "",
  eager = false,
  morph,
}: {
  src: string | null;
  color: string;
  icon: IconName;
  label?: string;
  alt?: string;
  sizes: string;
  className?: string;
  eager?: boolean;
  morph?: string;
}) {
  const frame = (
    <span className={`cover ${className}`} style={paint(color)}>
      {src ? (
        <>
          <Image src={src} alt={alt} fill sizes={sizes} preload={eager} className="zoom bg-sunken object-cover" />
          {label && <span className="cover-pill">{label}</span>}
        </>
      ) : (
        <>
          <Icon name={icon} className="cover-icon" />
          {label && <span className="cover-name">{label}</span>}
        </>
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
