import { strandOf, STRANDS } from "@/lib/content";
import { strandPaths } from "@/lib/strands";

const COLORS = Object.keys(STRANDS).slice(0, 5);

export function Message({ title, text, children }: { title: string; text: string; children: React.ReactNode }) {
  return (
    <div className="flex min-h-[min(40rem,74dvh)] flex-col justify-center py-12">
      <svg aria-hidden viewBox={`0 0 100 ${COLORS.length * 100}`} preserveAspectRatio="none" className="loose">
        {COLORS.map((color, i) => (
          <g key={color} style={{ stroke: strandOf(color) }}>
            {strandPaths(i, COLORS.length).map((path) => (
              <path key={path} d={path} vectorEffect="non-scaling-stroke" />
            ))}
          </g>
        ))}
      </svg>
      <h1 className="title mt-10 text-[clamp(2.25rem,5vw,4rem)]">{title}</h1>
      <p className="mt-3 max-w-lg text-lg text-muted">{text}</p>
      <div className="mt-7 flex flex-wrap gap-3">{children}</div>
    </div>
  );
}
