import Image from "next/image";
import Link from "next/link";

export function Logo({ className = "size-8" }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="4.5 4.5 24 24" className={`draw shrink-0 overflow-visible text-accent ${className}`}>
      <path
        d="M21.5 9.5A9.5 9.5 0 1 0 25.5 17H17"
        pathLength={1}
        fill="none"
        stroke="currentColor"
        strokeWidth="4.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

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
        <Logo className="size-6" />
      )}
      {!logoUrl && (
        <span aria-hidden className={`heading truncate text-[1.0625rem] ${hideName ? "hidden wide:inline" : ""}`}>
          {name}
        </span>
      )}
      <span className="sr-only">{name} home</span>
    </Link>
  );
}
