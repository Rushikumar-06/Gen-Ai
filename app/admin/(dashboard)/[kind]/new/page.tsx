import type { Metadata } from "next";
import { AdminTitle } from "@/components/admin-ui";
import { ContentForm } from "@/components/content-form";
import { isSuper } from "@/lib/access";
import { formFields, parseKind, requireKind, toFormValues } from "@/lib/admin";
import { KIND_LABELS } from "@/lib/content";

export async function generateMetadata({ params }: PageProps<"/admin/[kind]/new">): Promise<Metadata> {
  return { title: `New ${KIND_LABELS[parseKind((await params).kind)].one}` };
}

export default async function NewContentPage({ params }: PageProps<"/admin/[kind]/new">) {
  const kind = parseKind((await params).kind);
  const admin = await requireKind(kind);
  return (
    <>
      <AdminTitle
        title={`New ${KIND_LABELS[kind].one}`}
        note={admin.branch && !isSuper(admin) ? `For ${admin.branch.name}` : undefined}
        back={{ href: `/admin/${kind}`, label: KIND_LABELS[kind].many }}
      />
      <ContentForm
        kind={kind}
        fields={await formFields(kind)}
        id={null}
        status="DRAFT"
        defaults={toFormValues(kind, {
          author: admin.name,
          regStatus: "OPEN",
          regMode: "SITE",
          waitlist: true,
          position: 0,
        })}
      />
    </>
  );
}
