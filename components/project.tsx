import Link from "next/link";
import type { Project } from "@/generated/prisma/client";
import type { WithPhoto } from "@/lib/queries";
import { Avatar } from "./avatar";
import { Cover } from "./cover";
import { Icon } from "./icon";
import { Markdown } from "./markdown";
import { FORWARD, Path } from "./ui";

export const builderNames = (names: string) =>
  names
    .split(",")
    .map((name) => name.trim())
    .filter(Boolean);

function Builders({ names }: { names: string }) {
  const people = builderNames(names);
  return (
    <p className="flex items-center gap-2.5 text-[0.9375rem]">
      <span className="flex -space-x-1">
        {people.slice(0, 4).map((name) => (
          <span key={name} className="rounded-full ring-2 ring-bg">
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
  projects: WithPhoto<Project>[];
  heading?: "h2" | "h3";
  row?: boolean;
}) {
  return (
    <div className="cards-box">
      <ul className={`cards rise ${row ? "cards-row" : ""}`}>
        {projects.map((project, i) => (
          <li key={project.id} className="card group">
            <Cover
              src={project.photo}
              morph={project.id}
              eager={!row && i < 2}
              sizes="(min-width: 1800px) 40rem, (min-width: 700px) 45vw, 92vw"
            />
            <div className="flex flex-1 flex-col gap-1.5 pt-5">
              <Heading className="heading text-[1.375rem] break-words">
                <Link href={`/projects/${project.slug}`} transitionTypes={FORWARD} className="after:absolute after:inset-0">
                  <span className="sweep">{project.title}</span>
                </Link>
              </Heading>
              <p className="line-clamp-2 text-muted">{project.description}</p>
              <div className="mt-auto pt-2.5">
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
    <div className="grid gap-3 empty:hidden">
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

export function ProjectView({ project, children }: { project: WithPhoto<Project>; children?: React.ReactNode }) {
  return (
    <article>
      <header className="head">
        <span aria-hidden className="mesh" />
        <Path href="/projects" label="Projects" />
        <h1 data-enter="lines" className="title max-w-[24ch] text-[clamp(2.25rem,4.6vw,4.25rem)] break-words">{project.title}</h1>
        <p data-enter="lines" className="mt-5 max-w-3xl text-xl text-muted">
          {project.description}
        </p>
      </header>
      <div className="columns">
        <div className="column">
          <Cover
            src={project.photo}
            alt={project.coverUrl ? `Screenshot of ${project.title}` : ""}
            morph={project.id}
            eager
            drift={!project.coverUrl}
            sizes="(min-width: 1024px) 60vw, 92vw"
          />
          {project.body && (
            <div className="max-w-[46rem]">
              <Markdown>{project.body}</Markdown>
            </div>
          )}
        </div>
        <aside className="lift grid gap-8 lg:sticky lg:top-8">
          <div className="panel grid gap-5">
            <div>
              <h2 className="heading mb-3 text-lg">Built by</h2>
              <ul className="grid gap-2.5">
                {builderNames(project.builders).map((name) => (
                  <li key={name} className="flex min-w-0 items-center gap-3">
                    <Avatar name={name} size={36} />
                    <span className="min-w-0 break-words">{name}</span>
                  </li>
                ))}
              </ul>
            </div>
            <ProjectLinks project={project} />
          </div>
          {children}
        </aside>
      </div>
    </article>
  );
}
