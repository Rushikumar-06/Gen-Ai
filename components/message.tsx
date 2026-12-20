import type { Color } from "@/lib/content";
import { paint } from "./cover";
import { Icon, type IconName } from "./icon";

export type MessageTile = { color: Color; text?: string; icon?: IconName };

export function Message({
  tiles,
  title,
  text,
  children,
}: {
  tiles: MessageTile[];
  title: string;
  text: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-[min(38rem,70dvh)] flex-col items-center justify-center py-8 text-center">
      <div aria-hidden className="flex gap-3 sm:gap-4">
        {tiles.map(({ color, text, icon }, i) => (
          <span key={i} className="tile title" style={{ ...paint(color), "--i": i } as React.CSSProperties}>
            {icon ? <Icon name={icon} className="size-[0.95em]" /> : text}
          </span>
        ))}
      </div>
      <h1 className="title mt-9 text-[clamp(2rem,5vw,3.25rem)]">{title}</h1>
      <p className="mt-4 max-w-lg text-lg text-muted">{text}</p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">{children}</div>
    </div>
  );
}

export const NOT_FOUND: MessageTile[] = [
  { color: "blue", text: "4" },
  { color: "orange", text: "0" },
  { color: "green", text: "4" },
];
