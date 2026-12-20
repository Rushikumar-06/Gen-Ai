"use client";

export default function ErrorPage({ retry }: { error: unknown; retry: () => void }) {
  return (
    <main className="mx-auto max-w-3xl px-5 py-20">
      <h1 className="title text-4xl">This page didn&rsquo;t load</h1>
      <p className="mt-4 text-lg">The site couldn&rsquo;t reach its database. It usually recovers within a minute.</p>
      <button className="button mt-6" onClick={() => retry()}>
        Try again
      </button>
    </main>
  );
}
