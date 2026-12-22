import type { Metadata } from "next";
import { Toasts } from "@/components/toasts";

export const metadata: Metadata = { robots: { index: false } };

export default function SubmitLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      {children}
      <Toasts />
    </>
  );
}
