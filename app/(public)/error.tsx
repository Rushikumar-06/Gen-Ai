"use client";

import { ErrorMessage } from "@/components/error-message";

export default function PublicError({ retry }: { error: unknown; retry: () => void }) {
  return <ErrorMessage retry={retry} />;
}
