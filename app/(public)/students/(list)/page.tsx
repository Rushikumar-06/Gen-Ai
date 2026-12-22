import Link from "next/link";
import { BranchMenu } from "@/components/branch";
import { StudentGrid } from "@/components/student";
import { Empty, Filters, one, Page, PageIntro, pageNumber, Pagination, SearchField } from "@/components/ui";
import { getPerson } from "@/lib/person";
import { getPageText, listBranches, listStudents, PAGE_SIZE } from "@/lib/queries";

export const generateMetadata = () => getPageText("students");

export default async function StudentsPage({ searchParams }: PageProps<"/students">) {
  const params = await searchParams;
  const query = one(params.q).trim().slice(0, 100);
  const page = pageNumber(params.page);
  const [branches, text, person] = await Promise.all([listBranches(), getPageText("students"), getPerson()]);
  const branch = branches.find(({ slug }) => slug === one(params.branch));
  const { items, total } = await listStudents({ query, branch: branch?.slug, page });
  const kept = { q: query, branch: branch?.slug };
  return (
    <Page>
      <PageIntro
        title={text.title}
        tools={
          <Link href={person ? "/account/profile" : "/sign-up?next=/account/profile"} className="button">
            {person?.profile ? "Edit your profile" : "Add your profile"}
          </Link>
        }
      >
        {text.description}
      </PageIntro>
      <Filters>
        <SearchField path="/students" label="Search names and skills" query={query} hidden={{ branch: branch?.slug }} />
        <BranchMenu branches={branches} path="/students" params={{ q: query }} current={branch} />
      </Filters>
      {items.length > 0 ? (
        <StudentGrid students={items} heading="h2" />
      ) : (
        <Empty icon="student">
          {query || branch || page > 1 ? (
            <>
              Nobody matches.{" "}
              <Link className="link" href="/students">
                Show all students
              </Link>
            </>
          ) : (
            "No profiles yet. Students choose whether to publish theirs."
          )}
        </Empty>
      )}
      <Pagination path="/students" params={kept} page={page} total={total} size={PAGE_SIZE * 2} />
    </Page>
  );
}
