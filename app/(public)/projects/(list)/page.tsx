import Link from "next/link";
import { BranchMenu } from "@/components/branch";
import { ProjectCards } from "@/components/project";
import { Empty, Filters, one, Page, PageIntro, pageNumber, Pagination } from "@/components/ui";
import { getPageText, listBranches, listProjects, PAGE_SIZE } from "@/lib/queries";

export const generateMetadata = () => getPageText("projects");

export default async function ProjectsPage({ searchParams }: PageProps<"/projects">) {
  const params = await searchParams;
  const page = pageNumber(params.page);
  const [branches, text] = await Promise.all([listBranches(), getPageText("projects")]);
  const branch = branches.find(({ slug }) => slug === one(params.branch));
  const { items, total } = await listProjects({ page, branch: branch?.slug });
  return (
    <Page>
      <PageIntro title={text.title}>{text.description}</PageIntro>
      {branches.length > 0 && (
        <Filters>
          <BranchMenu branches={branches} path="/projects" params={{}} current={branch} />
        </Filters>
      )}
      {items.length > 0 ? (
        <ProjectCards projects={items} />
      ) : (
        <Empty icon="project">
          {branch ? (
            <>
              {branch.name} hasn’t shown a project yet.{" "}
              <Link className="link" href="/projects">
                Show all projects
              </Link>
            </>
          ) : (
            "No projects to show yet."
          )}
        </Empty>
      )}
      <Pagination path="/projects" params={{ branch: branch?.slug }} page={page} total={total} size={PAGE_SIZE} />
    </Page>
  );
}
