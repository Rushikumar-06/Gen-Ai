"use client";

import { ErrorMessage } from "@/components/error-message";
import "./globals.css";

export default function GlobalError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="en">
      <body>
        <title>This page didn’t load</title>
        <main className="flex min-h-dvh items-center justify-center px-5">
          <ErrorMessage retry={retry} />
        </main>
      </body>
    </html>
  );
}
