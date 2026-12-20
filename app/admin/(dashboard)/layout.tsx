import type { Metadata } from "next";
import Link from "next/link";
import { Toaster } from "sonner";
import { requireAdmin } from "@/lib/admin";
import { KIND_LABELS, KINDS } from "@/lib/content";
import { logOut } from "../actions";

export const metadata: Metadata = {
  title: { default: "Admin", template: "%s | GenAI Club admin" },
  robots: { index: false },
};

const OWNER_LINKS = [
  { href: "/admin/categories", label: "Categories" },
  { href: "/admin/settings", label: "Settings" },
];

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const admin = await requireAdmin();
  return (
    <>
      <header className="bg-surface">
        <div className="shell flex flex-wrap items-center justify-between gap-x-8 gap-y-1 py-3">
          <nav aria-label="Admin" className="-mx-2 flex flex-wrap">
            <Link href="/admin" className="flex min-h-11 items-center px-2 font-extrabold hover:underline">
              Dashboard
            </Link>
            {KINDS.map((kind) => (
              <Link
                key={kind}
                href={`/admin/${kind}`}
                className="flex min-h-11 items-center px-2 font-semibold hover:underline"
              >
                {KIND_LABELS[kind].many}
              </Link>
            ))}
            {admin.role === "OWNER" &&
              OWNER_LINKS.map(({ href, label }) => (
                <Link
                  key={href}
                  href={href}
                  className="flex min-h-11 items-center px-2 font-semibold hover:underline"
                >
                  {label}
                </Link>
              ))}
            <Link href="/" className="flex min-h-11 items-center px-2 font-semibold hover:underline">
              View site
            </Link>
          </nav>
          <form action={logOut} className="flex items-center gap-4">
            <span className="text-muted">{admin.name}</span>
            <button className="min-h-11 font-semibold underline underline-offset-4">Sign out</button>
          </form>
        </div>
      </header>
      <main className="shell flex-1 pt-10 pb-24">{children}</main>
      <Toaster position="bottom-right" richColors closeButton />
    </>
  );
}
