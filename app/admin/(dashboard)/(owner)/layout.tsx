import { requireOwner } from "@/lib/admin";

export default async function OwnerLayout({ children }: { children: React.ReactNode }) {
  await requireOwner();
  return children;
}
