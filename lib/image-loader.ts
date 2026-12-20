"use client";

export default function cloudinaryLoader({ src, width }: { src: string; width: number }) {
  if (src.startsWith("/photos/")) return `${src}-${width > 800 ? 1600 : 800}.webp`;
  return src.replace("/image/upload/", `/image/upload/f_auto,q_auto,c_limit,w_${width}/`);
}
