import { parseKind, requireKind } from "@/lib/admin";

export default async function KindLayout({ children, params }: LayoutProps<"/admin/[kind]">) {
  await requireKind(parseKind((await params).kind));
  return children;
}
