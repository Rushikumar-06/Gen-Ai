import Link from "next/link";
import { Message, NOT_FOUND } from "@/components/message";

export default function PublicNotFound() {
  return (
    <Message tiles={NOT_FOUND} title="This page doesn’t exist" text="It may have moved, or the link may be wrong.">
      <Link className="button" href="/">
        Go to the home page
      </Link>
      <Link className="button-quiet" href="/search">
        Search the site
      </Link>
    </Message>
  );
}
