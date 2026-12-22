import { requireSuper } from "@/lib/admin";

export default async function SuperLayout({ children }: { children: React.ReactNode }) {
  await requireSuper();
  return children;
}
