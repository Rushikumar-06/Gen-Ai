import { parseKind } from "@/lib/admin";

export default async function KindLayout({ children, params }: LayoutProps<"/admin/[kind]">) {
  parseKind((await params).kind);
  return children;
}
