import { Icon, type IconName } from "./icon";

export function Message({
  art,
  title,
  text,
  children,
}: {
  art: string | { icon: IconName };
  title: string;
  text: string;
  children: React.ReactNode;
}) {
  return (
    <div className="ease-in relative isolate flex min-h-[min(40rem,74dvh)] flex-col items-start justify-center py-12">
      {typeof art === "string" ? (
        <p aria-hidden className="title ribbon-text -ml-1 pr-2 text-[clamp(7rem,24vw,17rem)] leading-[0.95]!">
          {art}
        </p>
      ) : (
        <p aria-hidden className="ribbon-icon">
          <svg width="0" height="0" className="absolute">
            <linearGradient id="ribbon-line" x2="1" y2="1">
              <stop stopColor="#3f8cff" />
              <stop offset=".35" stopColor="#533afd" />
              <stop offset=".65" stopColor="#e23fe2" />
              <stop offset="1" stopColor="#ff6a4a" />
            </linearGradient>
          </svg>
          <Icon name={art.icon} className="size-28 sm:size-36" />
        </p>
      )}
      <h1 className="title mt-6 text-[clamp(2rem,5vw,3.5rem)]" style={{ "--i": 1 } as React.CSSProperties}>
        {title}
      </h1>
      <p className="mt-4 max-w-lg text-lg text-muted" style={{ "--i": 2 } as React.CSSProperties}>
        {text}
      </p>
      <div className="mt-8 flex flex-wrap gap-3" style={{ "--i": 3 } as React.CSSProperties}>
        {children}
      </div>
    </div>
  );
}
