"use client";

export default function PublicError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <div className="max-w-xl">
      <h1 className="title text-4xl">This page didn’t load</h1>
      <p className="mt-4 text-lg text-muted">Something failed on our side. It usually recovers within a minute.</p>
      <button className="button mt-6" onClick={() => retry()}>
        Try again
      </button>
    </div>
  );
}
