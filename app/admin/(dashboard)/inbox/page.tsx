import type { Metadata } from "next";
import { deleteMessage, markMessage } from "@/app/admin/manage-actions";
import { ActionButton } from "@/components/action-button";
import { AdminTitle, Badge } from "@/components/admin-ui";
import { BranchName } from "@/components/branch";
import { Empty, href, one, pageNumber, Pagination, SearchField, Tabs } from "@/components/ui";
import { ADMIN_PAGE_SIZE, adminPage, requireSuper } from "@/lib/admin";
import { prisma } from "@/lib/prisma";
import { BRANCH } from "@/lib/queries";
import { formatDateTime } from "@/lib/rules";

export const metadata: Metadata = { title: "Inbox" };

export default async function InboxPage({ searchParams }: PageProps<"/admin/inbox">) {
  await requireSuper();
  const search = await searchParams;
  const query = one(search.q).trim().slice(0, 100);
  const unread = one(search.show) === "unread" ? "unread" : undefined;
  const page = pageNumber(search.page);
  const contains = { contains: query, mode: "insensitive" } as const;
  const where = {
    ...(unread && { readAt: null }),
    ...(query && { OR: [{ name: contains }, { email: contains }, { body: contains }] }),
  };
  const [messages, total] = await Promise.all([
    prisma.message.findMany({
      where,
      include: BRANCH,
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      ...adminPage(page),
    }),
    prisma.message.count({ where }),
  ]);

  return (
    <>
      <AdminTitle title="Inbox" note="Messages from the contact page. Replies open in your email app." />
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <Tabs
          label="Messages"
          items={[
            { href: href("/admin/inbox", { q: query }), label: "All", active: !unread },
            { href: href("/admin/inbox", { q: query, show: "unread" }), label: "Unread", active: !!unread },
          ]}
        />
        <SearchField path="/admin/inbox" query={query} label="Search messages" hidden={{ show: unread }} />
      </div>
      {messages.length === 0 && (
        <Empty icon="mail">{query ? "No messages match." : unread ? "You’ve read everything." : "No messages yet."}</Empty>
      )}
      <ul className="list empty:hidden">
        {messages.map((message) => (
          <li key={message.id} className="py-5! sm:px-6!">
            <h2 className="heading flex flex-wrap items-center gap-3 text-lg">
              <span className="break-words">{message.name}</span>
              {!message.readAt && <Badge tone="hot">New</Badge>}
            </h2>
            <p className="flex flex-wrap gap-x-3 text-[0.9375rem] text-muted">
              <span className="wrap-anywhere">{message.email}</span>
              {message.branch && <BranchName branch={message.branch} />}
              <span>{formatDateTime(message.createdAt)}</span>
            </p>
            <p className="mt-3 max-w-4xl break-words whitespace-pre-line">{message.body}</p>
            <div className="mt-2 flex flex-wrap items-center gap-x-5">
              <a
                className="text-button text-accent"
                href={`mailto:${encodeURIComponent(message.email).replace("%40", "@")}?subject=${encodeURIComponent("Re: your message")}&body=${encodeURIComponent(`\n\n${message.name} wrote:\n${message.body.slice(0, 1000)}`)}`}
              >
                Reply<span className="sr-only"> to {message.name}</span>
              </a>
              <ActionButton action={markMessage.bind(null, message.id, !message.readAt)}>
                Mark as {message.readAt ? "unread" : "read"}
              </ActionButton>
              <ActionButton
                action={deleteMessage.bind(null, message.id)}
                question={`Delete the message from ${message.name}? This can’t be undone.`}
                done="Message deleted"
                className="text-button text-danger"
              >
                Delete<span className="sr-only"> message from {message.name}</span>
              </ActionButton>
            </div>
          </li>
        ))}
      </ul>
      <Pagination
        path="/admin/inbox"
        params={{ q: query, show: unread }}
        page={page}
        total={total}
        size={ADMIN_PAGE_SIZE}
      />
    </>
  );
}
