import Image from "next/image";
import Link from "next/link";

export function Brand({
  href,
  name,
  logoUrl,
  hideName = false,
  className = "",
}: {
  href: string;
  name: string;
  logoUrl: string;
  hideName?: boolean;
  className?: string;
}) {
  return (
    <Link href={href} className={`brand ${className}`}>
      {logoUrl ? (
        <Image
          src={logoUrl}
          alt=""
          width={180}
          height={44}
          className="h-10 w-auto max-w-40 rounded-lg bg-white object-contain p-1 in-[.sidebar]:max-w-16 wide:max-w-44!"
        />
      ) : (
        <Image src="/icon.svg" alt="" width={36} height={36} unoptimized className="size-9 shrink-0" />
      )}
      {!logoUrl && (
        <span aria-hidden className={`title truncate text-lg ${hideName ? "hidden wide:inline" : ""}`}>
          {name}
        </span>
      )}
      <span className="sr-only">{name} home</span>
    </Link>
  );
}
