import { ContentForm } from "@/components/content-form";
import { formFields, parseKind, requireAdmin, toFormValues } from "@/lib/admin";
import { KIND_LABELS } from "@/lib/content";

export default async function NewContentPage({ params }: PageProps<"/admin/[kind]/new">) {
  const kind = parseKind((await params).kind);
  const admin = await requireAdmin();
  return (
    <>
      <h1 className="mb-8 text-4xl font-extrabold tracking-tight">New {KIND_LABELS[kind].one}</h1>
      <ContentForm
        kind={kind}
        fields={await formFields(kind)}
        id={null}
        status="DRAFT"
        defaults={toFormValues(kind, { author: admin.name, regStatus: "OPEN", regMode: "LINK", position: 0 })}
      />
    </>
  );
}
