import { strandPaths } from "@/lib/strands";

const STRANDS = [0, 1, 2, 3, 4];

export function Message({ title, text, children }: { title: string; text: string; children: React.ReactNode }) {
  return (
    <div className="flex min-h-[min(40rem,74dvh)] flex-col justify-center py-12">
      <svg aria-hidden viewBox={`0 0 100 ${STRANDS.length * 100}`} preserveAspectRatio="none" className="loose">
        {STRANDS.map((i) => (
          <g key={i}>
            {strandPaths(i, STRANDS.length).map((path) => (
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
