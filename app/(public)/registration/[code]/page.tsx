import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CopyButton } from "@/components/copy-button";
import { EventFacts } from "@/components/event";
import { Icon } from "@/components/icon";
import { CancelForm } from "@/components/public-forms";
import { Page } from "@/components/ui";
import { findRegistration } from "@/lib/registration";
import { isPastEvent } from "@/lib/rules";
import { absolute } from "@/lib/site";

export const metadata: Metadata = { title: "Your registration", robots: { index: false, follow: false } };

export default async function RegistrationPage({ params }: PageProps<"/registration/[code]">) {
  const registration = await findRegistration((await params).code);
  if (!registration) notFound();
  const { event, status, name, email, position, code } = registration;
  const now = new Date();
  const past = isPastEvent(event, now);
  const live = event.status === "PUBLISHED";
  const heading = {
    CONFIRMED: "You have a seat",
    WAITLISTED: "You’re on the waitlist",
    CANCELLED: "Your place is cancelled",
  }[status];

  return (
    <Page key={status}>
      <header className="head">
        <span aria-hidden className="mesh" />
        <Icon
          name={status === "CONFIRMED" ? "check" : status === "WAITLISTED" ? "clock" : "close"}
          className={`draw mb-4 size-12 ${status === "CONFIRMED" ? "text-good" : status === "WAITLISTED" ? "text-hot" : "text-muted"}`}
        />
        <h1 data-enter="lines" className="title text-[clamp(2.5rem,5vw,4.25rem)]">
          {heading}
        </h1>
        <p data-enter="lines" className="mt-4 max-w-2xl text-lg break-words text-muted">
          {status === "CONFIRMED" && `${name}, you’re registered as ${email}.`}
          {status === "WAITLISTED" &&
            `${name}, you’re number ${position} in line. If someone cancels, this page will show that you have a seat.`}
          {status === "CANCELLED" && `${name}, you no longer have a place at this event.`}
        </p>
      </header>
      <div className="columns">
        <section className="lift panel sm:p-8">
          <h2 className="heading mb-5 text-2xl">
            {live ? (
              <Link href={`/events/${event.slug}`} className="sweep">
                {event.title}
              </Link>
            ) : (
              event.title
            )}
          </h2>
          <EventFacts event={event} now={now} />
        </section>

        {status !== "CANCELLED" && !past && (
          <aside className="lift grid gap-8">
            <section>
              <h2 className="heading text-lg">Save this page</h2>
              <p className="mt-1 mb-4 text-muted">
                We don’t send emails, so this private link is how you check or cancel your place.
              </p>
              <CopyButton text={absolute(`/registration/${code}`)}>Copy link</CopyButton>
            </section>
            <div className="flex flex-wrap items-start gap-3">
              {live && (
                <a className="button-quiet" href={`/events/${event.slug}/calendar.ics`} download>
                  <Icon name="calendar" />
                  Add to calendar
                </a>
              )}
              <CancelForm code={code} />
            </div>
          </aside>
        )}
        {status === "CANCELLED" && live && !past && (
          <p>
            <Link className="button" href={`/events/${event.slug}#register`}>
              Register again
            </Link>
          </p>
        )}
      </div>
    </Page>
  );
}
