import Image from "next/image";
import type { Project } from "@/generated/prisma/client";
import { Markdown } from "./markdown";

export function ProjectView({ project }: { project: Project }) {
  return (
    <article className="mx-auto w-full max-w-[46rem] px-5 pt-10 sm:px-8 sm:pt-16">
      <h1 className="text-4xl leading-[1.08] font-extrabold tracking-tight sm:text-5xl">{project.title}</h1>
      <p className="mt-5 text-xl text-muted">{project.description}</p>
      <p className="mt-5 text-muted">Built by {project.builders}</p>
      <div className="mt-6 flex flex-wrap gap-3 empty:hidden">
        {project.demoUrl && (
          <a className="button" href={project.demoUrl} target="_blank" rel="noopener noreferrer">
            Open the demo
          </a>
        )}
        {project.repoUrl && (
          <a className="button-quiet" href={project.repoUrl} target="_blank" rel="noopener noreferrer">
            View the code
          </a>
        )}
      </div>
      {project.coverUrl && (
        <Image
          src={project.coverUrl}
          alt={`Screenshot of ${project.title}`}
          width={1280}
          height={800}
          sizes="(min-width: 768px) 42rem, 92vw"
          className="mt-8 h-auto w-full rounded-md"
        />
      )}
      {project.body && (
        <div className="mt-10">
          <Markdown>{project.body}</Markdown>
        </div>
      )}
    </article>
  );
}
