import Link from "next/link";
import { Cover } from "./cover";

export function NotFoundMessage() {
  return (
    <div className="max-w-xl">
      <Cover src={null} seed="nothing-here" color="yellow" sizes="20rem" className="max-w-64" eager />
      <h1 className="title mt-8 text-[clamp(2.25rem,5vw,3.5rem)]">This page doesn’t exist</h1>
      <p className="mt-4 text-lg text-muted">It may have moved, or the link may be wrong.</p>
      <div className="mt-7 flex flex-wrap gap-3">
        <Link className="button" href="/">
          Go to the home page
        </Link>
        <Link className="button-quiet" href="/search">
          Search
        </Link>
      </div>
    </div>
  );
}
