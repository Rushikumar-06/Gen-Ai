import Link from "next/link";
import { strandOf } from "@/lib/content";
import type { BranchAtWork, BranchTag as Tagged } from "@/lib/queries";
import { byCollege, formatDate } from "@/lib/rules";
import { currentPaths, strandPaths } from "@/lib/strands";
import { Icon } from "./icon";
import { Menu } from "./menu";
import { FORWARD, href } from "./ui";

export function BranchName({ branch, link = false }: { branch: Tagged | null; link?: boolean }) {
  if (!branch) return <span className="branch branch-all">All branches</span>;
  const { name, slug, color, college } = branch;
  return link ? (
    <Link href={`/branches/${slug}`} title={college} className="branch relative z-1 hover:text-ink hover:underline" style={strandOf(color)}>
      {name}
    </Link>
  ) : (
    <span className="branch" style={strandOf(color)}>
      {name}
    </span>
  );
}

export function BranchMenu({
  branches,
  path,
  params,
  current,
}: {
  branches: Tagged[];
  path: string;
  params: Record<string, string | undefined>;
  current?: Tagged;
}) {
  if (branches.length === 0) return null;
  const { alone, shared } = byCollege(branches);
  const item = (label: string, slug?: string, color?: string) => (
    <li key={slug ?? ""}>
      <Link
        href={href(path, { ...params, branch: slug })}
        scroll={false}
        aria-current={current?.slug === slug ? "true" : undefined}
        className="menu-item"
        style={color ? strandOf(color) : undefined}
      >
        <span className={`branch ${color ? "" : "branch-all"}`}>{label}</span>
        <Icon name="check" className="ml-auto size-4 opacity-0" />
      </Link>
    </li>
  );
  return (
    <Menu
      id="branch-menu"
      className="button-quiet"
      button={
        <>
          <span className="sr-only">Branch: </span>
          {current ? <BranchName branch={current} /> : "All branches"}
          <Icon name="down" className="size-4" />
        </>
      }
    >
      <ul>
        {item("All branches")}
        {alone.map(({ name, slug, color }) => item(name, slug, color))}
      </ul>
      {shared.map(([college, items]) => (
        <section key={college}>
          <h2 className="px-3 pt-3 pb-1 text-sm text-muted">{college}</h2>
          <ul>{items.map(({ name, slug, color }) => item(name, slug, color))}</ul>
        </section>
      ))}
    </Menu>
  );
}

export function Strands({
  branches,
  now,
  heading: Heading = "h3",
}: {
  branches: BranchAtWork[];
  now: Date;
  heading?: "h2" | "h3";
}) {
  return (
    <ul className="strands" style={{ "--count": branches.length } as React.CSSProperties}>
      {branches.map((branch, i) => {
        const next = branch.events[0];
        const students = branch._count.people;
        return (
          <li key={branch.id} className="group" style={strandOf(branch.color)}>
            <svg aria-hidden viewBox={`0 0 100 ${branches.length * 100}`} preserveAspectRatio="none" className="strand">
              {strandPaths(i, branches.length).map((path) => (
                <path key={path} d={path} vectorEffect="non-scaling-stroke" />
              ))}
            </svg>
            <div className="min-w-0 flex-1">
              <Heading className="heading text-xl break-words max-sm:line-clamp-2 sm:text-2xl">
                <Link href={`/branches/${branch.slug}`} transitionTypes={FORWARD} className="after:absolute after:inset-0">
                  <span className="hop">{branch.name}</span>
                </Link>
              </Heading>
              <p className="mt-0.5 line-clamp-2 text-[0.9375rem] text-muted">
                {branch.college}
                {students > 0 && `, ${students} ${students === 1 ? "student" : "students"}`}
              </p>
            </div>
            {next && (
              <p className="min-w-0 basis-56 text-[0.9375rem] max-lg:hidden">
                {next.startAt <= now ? (
                  <span className="block font-semibold text-hot">Happening now</span>
                ) : (
                  <span className="block text-muted">Next, on {formatDate(next.startAt)}</span>
                )}
                <span className="block truncate font-semibold">{next.title}</span>
              </p>
            )}
            <Icon name="next" className="size-5 text-muted transition-transform duration-200 group-hover:translate-x-1 group-hover:text-ink" />
          </li>
        );
      })}
    </ul>
  );
}

export function Current({ color, className = "max-md:h-21" }: { color: string; className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 900 200" preserveAspectRatio="none" className={`current ${className}`} style={strandOf(color)}>
      {currentPaths().map((path) => (
        <path key={path} d={path} vectorEffect="non-scaling-stroke" />
      ))}
    </svg>
  );
}
