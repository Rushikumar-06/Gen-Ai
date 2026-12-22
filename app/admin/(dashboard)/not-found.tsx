import Link from "next/link";
import { Message } from "@/components/message";

export default function AdminNotFound() {
  return (
    <Message title="Nothing here" text="It may have been deleted, or your role doesn’t cover it.">
      <Link className="button" href="/admin">
        Go to the dashboard
      </Link>
    </Message>
  );
}
