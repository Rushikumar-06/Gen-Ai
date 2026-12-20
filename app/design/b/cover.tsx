import { hash, links } from "@/lib/attention";

export function ArcCover({ title }: { title: string }) {
  const words = title.split(/\s+/).slice(0, 8);
  const total = words.reduce((sum, word) => sum + word.length + 2, 0);
  const marks = words.map((word, i) => {
    const before = words.slice(0, i).reduce((sum, other) => sum + other.length + 2, 0);
    return { x: 40 + (before / total) * 560, width: (word.length / total) * 560 };
  });
  const from = hash(title) % words.length;
  const center = (i: number) => marks[i].x + marks[i].width / 2;
  return (
    <svg aria-hidden viewBox="0 0 640 400" className="b-cover" preserveAspectRatio="xMidYMid slice">
      {links(words, from).map(({ to, weight }) => {
        const height = 300 - Math.min(250, 60 + Math.abs(center(to) - center(from)) * 0.62);
        return (
          <path
            key={to}
            d={`M${center(from)} 296 C${center(from)} ${height} ${center(to)} ${height} ${center(to)} 296`}
            strokeWidth={2 + weight * 10}
          />
        );
      })}
      {marks.map((mark, i) => (
        <rect key={i} x={mark.x} y="308" width={mark.width} height="22" className={i === from ? "b-cover-from" : ""} />
      ))}
    </svg>
  );
}
