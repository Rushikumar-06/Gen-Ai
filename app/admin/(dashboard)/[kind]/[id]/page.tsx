import { ContentForm } from "@/components/content-form";
import { DeleteButton } from "@/components/delete-button";
import { formFields, getContent, parseKind, toFormValues } from "@/lib/admin";
import { KIND_LABELS } from "@/lib/content";

export default async function EditContentPage({ params }: PageProps<"/admin/[kind]/[id]">) {
  const { kind: kindParam, id } = await params;
  const kind = parseKind(kindParam);
  const [{ item }, fields] = await Promise.all([getContent(kind, id), formFields(kind)]);
  return (
    <>
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-4xl font-extrabold tracking-tight">Edit {KIND_LABELS[kind].one}</h1>
        <DeleteButton kind={kind} id={id} title={"title" in item ? item.title : item.name} />
      </div>
      <ContentForm kind={kind} fields={fields} id={id} status={item.status} defaults={toFormValues(kind, item)} />
    </>
  );
}
