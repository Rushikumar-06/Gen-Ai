import Link from "next/link";
import type { Project } from "@/generated/prisma/client";
import { COLORS } from "@/lib/content";
import { hash } from "@/lib/rules";
import { Avatar } from "./avatar";
import { Cover } from "./cover";
import { Icon } from "./icon";
import { Markdown } from "./markdown";

const tones = Object.keys(COLORS);
export const projectColor = (slug: string) => tones[(hash(slug) >>> 8) % tones.length];

export function Builders({ names }: { names: string }) {
  const people = names
    .split(",")
    .map((name) => name.trim())
    .filter(Boolean);
  return (
    <p className="flex items-center gap-2.5 text-[0.9375rem]">
      <span className="flex -space-x-1">
        {people.slice(0, 4).map((name) => (
          <span key={name} className="rounded-full ring-2 ring-surface">
            <Avatar name={name} size={28} />
          </span>
        ))}
      </span>
      <span>
        <span className="text-muted">Built by</span> <span className="font-semibold">{people.join(", ")}</span>
      </span>
    </p>
  );
}

export function ProjectCards({
  projects,
  heading: Heading = "h2",
  row = false,
}: {
  projects: Project[];
  heading?: "h2" | "h3";
  row?: boolean;
}) {
  return (
    <div className="cards-box">
      <ul className={`cards rise ${row ? "cards-row" : ""}`}>
        {projects.map((project, i) => (
          <li key={project.id} className="card group">
            <Cover
              src={project.coverUrl}
              color={projectColor(project.slug)}
              icon="project"
              morph={project.id}
              eager={!row && i < 2}
              sizes="(min-width: 1800px) 24rem, (min-width: 1024px) 30vw, (min-width: 640px) 45vw, 92vw"
            />
            <div className="flex flex-1 flex-col gap-2 p-5">
              <Heading className="heading text-xl break-words">
                <Link href={`/projects/${project.slug}`} className="after:absolute after:inset-0">
                  <span className="draw">{project.title}</span>
                </Link>
              </Heading>
              <p className="line-clamp-2 text-muted">{project.description}</p>
              <div className="mt-auto pt-3">
                <Builders names={project.builders} />
              </div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function ProjectLinks({ project }: { project: Pick<Project, "demoUrl" | "repoUrl"> }) {
  return (
    <div className="flex flex-wrap gap-3 empty:hidden">
      {project.demoUrl && (
        <a className="button" href={project.demoUrl} target="_blank" rel="noopener noreferrer">
          Open the demo
          <Icon name="external" className="size-4" />
        </a>
      )}
      {project.repoUrl && (
        <a className="button-quiet" href={project.repoUrl} target="_blank" rel="noopener noreferrer">
          View the code
          <Icon name="external" className="size-4" />
        </a>
      )}
    </div>
  );
}

export function ProjectView({ project }: { project: Project }) {
  return (
    <article>
      <header className="max-w-[46rem]">
        <h1 className="title text-[clamp(2.25rem,5vw,3.5rem)] break-words">{project.title}</h1>
        <p className="mt-4 text-xl text-muted">{project.description}</p>
        <div className="mt-6">
          <Builders names={project.builders} />
        </div>
        <div className="mt-6">
          <ProjectLinks project={project} />
        </div>
      </header>
      <Cover
        src={project.coverUrl}
        color={projectColor(project.slug)}
        icon="project"
        alt={project.coverUrl ? `Screenshot of ${project.title}` : ""}
        morph={project.id}
        eager
        sizes="(min-width: 1024px) 48rem, 92vw"
        className={`mt-8 rounded-2xl ${project.coverUrl ? "" : "aspect-3/1"}`}
      />
      {project.body && (
        <div className="mt-10 max-w-[44rem]">
          <Markdown>{project.body}</Markdown>
        </div>
      )}
    </article>
  );
}
