import { ProjectCards } from "@/components/project";
import { Empty, Page, PageIntro, pageNumber, Pagination } from "@/components/ui";
import { getPageText, listProjects, PAGE_SIZE } from "@/lib/queries";

export const generateMetadata = () => getPageText("projects");

export default async function ProjectsPage({ searchParams }: PageProps<"/projects">) {
  const page = pageNumber((await searchParams).page);
  const [text, { items, total }] = await Promise.all([getPageText("projects"), listProjects(page)]);
  return (
    <Page>
      <PageIntro title={text.title}>{text.description}</PageIntro>
      {items.length > 0 ? <ProjectCards projects={items} /> : <Empty icon="project">No projects to show yet.</Empty>}
      <Pagination path="/projects" params={{}} page={page} total={total} size={PAGE_SIZE} />
    </Page>
  );
}
