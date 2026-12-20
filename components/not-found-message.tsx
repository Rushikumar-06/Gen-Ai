import Link from "next/link";

export function NotFoundMessage() {
  return (
    <div className="shell pt-16">
      <h1 className="text-4xl font-extrabold tracking-tight sm:text-6xl">Page not found</h1>
      <p className="mt-4 text-lg">
        It may have been moved or taken down.{" "}
        <Link className="link" href="/">
          Go to the homepage
        </Link>
      </p>
    </div>
  );
}
