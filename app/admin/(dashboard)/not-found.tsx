import Link from "next/link";
import { Message } from "@/components/message";

export default function AdminNotFound() {
  return (
    <Message art="404" title="Nothing here" text="It may have been deleted, or only owners can open it.">
      <Link className="button" href="/admin">
        Go to the dashboard
      </Link>
    </Message>
  );
}
