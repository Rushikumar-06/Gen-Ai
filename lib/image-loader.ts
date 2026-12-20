"use client";

export default function cloudinaryLoader({ src, width }: { src: string; width: number }) {
  return src.replace("/image/upload/", `/image/upload/f_auto,q_auto,c_limit,w_${width}/`);
}
