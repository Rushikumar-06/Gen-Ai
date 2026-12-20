import type { Metadata } from "next";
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
      <ProjectView project={project}>
        <Share url={absolute(`/projects/${project.slug}`)} title={project.title} />
      </ProjectView>
    </Page>
  );
}
