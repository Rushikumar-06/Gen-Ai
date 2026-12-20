import { ContentForm } from "@/components/content-form";
import { DeleteButton } from "@/components/delete-button";
import { getContent, parseKind, toFormValues } from "@/lib/admin";
import { KIND_LABELS } from "@/lib/content";

export default async function EditContentPage({ params }: PageProps<"/admin/[kind]/[id]">) {
  const { kind: kindParam, id } = await params;
  const kind = parseKind(kindParam);
  const { item } = await getContent(kind, id);
  return (
    <>
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-4xl font-extrabold tracking-tight">Edit {KIND_LABELS[kind].one}</h1>
        <DeleteButton kind={kind} id={id} title={item.title} />
      </div>
      <ContentForm kind={kind} id={id} status={item.status} defaults={toFormValues(kind, item)} />
    </>
  );
}
