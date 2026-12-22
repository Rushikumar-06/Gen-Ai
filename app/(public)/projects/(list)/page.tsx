import Link from "next/link";
import { BranchMenu } from "@/components/branch";
import { ProjectCards } from "@/components/project";
import { Empty, Filters, one, Page, PageIntro, pageNumber, Pagination, SearchField } from "@/components/ui";
import { getPageText, listBranches, listProjects, PAGE_SIZE } from "@/lib/queries";

export const generateMetadata = () => getPageText("projects");

export default async function ProjectsPage({ searchParams }: PageProps<"/projects">) {
  const params = await searchParams;
  const page = pageNumber(params.page);
  const query = one(params.q).trim().slice(0, 100);
  const [branches, text] = await Promise.all([listBranches(), getPageText("projects")]);
  const branch = branches.find(({ slug }) => slug === one(params.branch));
  const { items, total } = await listProjects({ page, query, branch: branch?.slug });
  const kept = { q: query, branch: branch?.slug };
  return (
    <Page>
      <PageIntro
        title={text.title}
        tools={
          <Link href="/submit/project" className="button">
            Show a project
          </Link>
        }
      >
        {text.description}
      </PageIntro>
      <Filters>
        <SearchField path="/projects" label="Search by project or student" query={query} hidden={{ branch: branch?.slug }} />
        <BranchMenu branches={branches} path="/projects" params={{ q: query }} current={branch} />
      </Filters>
      {query && items.length > 0 && (
        <p className="mb-6 text-muted">
          {total} {total === 1 ? "project matches" : "projects match"} “{query}”.
        </p>
      )}
      {items.length > 0 ? (
        <ProjectCards projects={items} />
      ) : (
        <Empty icon="project">
          {query || branch ? (
            <>
              {query ? `No projects match “${query}”.` : `${branch?.name} hasn’t shown a project yet.`}{" "}
              <Link className="link" href="/projects">
                Show all projects
              </Link>
            </>
          ) : (
            "No projects to show yet."
          )}
        </Empty>
      )}
      <Pagination path="/projects" params={kept} page={page} total={total} size={PAGE_SIZE} />
    </Page>
  );
}
