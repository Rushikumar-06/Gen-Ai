import Link from "next/link";

export default function AdminNotFound() {
  return (
    <div className="max-w-xl">
      <h1 className="title text-4xl">Nothing here</h1>
      <p className="mt-4 text-lg text-muted">
        It may have been deleted, or only owners can open it.
      </p>
      <Link className="button mt-6" href="/admin">
        Go to the dashboard
      </Link>
    </div>
  );
}
