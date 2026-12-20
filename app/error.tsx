"use client";

import { ErrorMessage } from "@/components/error-message";

export default function ErrorPage({ retry }: { error: unknown; retry: () => void }) {
  return (
    <main className="flex min-h-dvh items-center justify-center px-5">
      <ErrorMessage retry={retry} />
    </main>
  );
}
