import Link from "next/link";
import { Strands } from "@/components/branch";
import { Empty, Page, PageIntro } from "@/components/ui";
import { getPerson } from "@/lib/person";
import { branchesAtWork, getPageText, getSettings } from "@/lib/queries";

export const generateMetadata = () => getPageText("branches");

export default async function BranchesPage() {
  const now = new Date();
  const [text, branches, person, { college }] = await Promise.all([
    getPageText("branches"),
    branchesAtWork(now),
    getPerson(),
    getSettings(),
  ]);
  return (
    <Page>
      <PageIntro
        title={text.title}
        tools={
          !person &&
          branches.length > 0 && (
            <Link href="/sign-up" className="button">
              Join your branch
            </Link>
          )
        }
      >
        {text.description}
      </PageIntro>
      {branches.length > 0 ? (
        <>
          {college && <h2 className="title mb-4 text-2xl break-words sm:text-3xl">{college}</h2>}
          <Strands branches={branches} now={now} heading={college ? "h3" : "h2"} />
        </>
      ) : (
        <Empty icon="branch">The club’s branches will show up here once they’re added.</Empty>
      )}
    </Page>
  );
}
