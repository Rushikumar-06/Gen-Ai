import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ProjectView } from "@/components/project";
import { Share } from "@/components/share";
import { Page } from "@/components/ui";
import { getProject } from "@/lib/queries";
import { absolute } from "@/lib/site";

export async function generateMetadata({ params }: PageProps<"/projects/[slug]">): Promise<Metadata> {
  const project = await getProject((await params).slug);
  if (!project) return { title: "Page not found" };
  const { title, description, coverUrl, slug } = project;
  return {
    title,
    description,
    alternates: { canonical: `/projects/${slug}` },
    openGraph: { title, description, images: [coverUrl ?? `/og/projects/${slug}`] },
  };
}

export default async function ProjectPage({ params }: PageProps<"/projects/[slug]">) {
  const project = await getProject((await params).slug);
  if (!project) notFound();
  return (
    <Page key={project.id}>
      <div className="columns">
        <div className="column">
          <ProjectView project={project} />
        </div>
        <aside className="grid gap-8 lg:sticky lg:top-9">
          <Share url={absolute(`/projects/${project.slug}`)} title={project.title} />
          <Link href="/projects" className="link justify-self-start">
            All projects
          </Link>
        </aside>
      </div>
    </Page>
  );
}
