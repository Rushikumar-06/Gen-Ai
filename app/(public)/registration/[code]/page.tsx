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
    <Page>
      <div className="max-w-[46rem]">
        <p
          className={`mb-5 inline-flex size-14 items-center justify-center rounded-xl ${status === "CONFIRMED" ? "bg-good-soft text-good" : status === "WAITLISTED" ? "bg-hot-soft text-hot" : "bg-sunken text-muted"}`}
        >
          <Icon
            name={status === "CONFIRMED" ? "check" : status === "WAITLISTED" ? "clock" : "close"}
            className="size-7"
          />
        </p>
        <h1 className="title text-[clamp(2.25rem,5vw,3.5rem)]">{heading}</h1>
        <p className="mt-4 text-lg text-muted">
          {status === "CONFIRMED" && `${name}, you’re registered as ${email}.`}
          {status === "WAITLISTED" &&
            `${name}, you’re number ${position} in line. If someone cancels, this page will show that you have a seat.`}
          {status === "CANCELLED" && `${name}, you no longer have a place at this event.`}
        </p>

        <section className="panel mt-8">
          <h2 className="heading mb-5 text-2xl">
            {live ? (
              <Link href={`/events/${event.slug}`} className="draw">
                {event.title}
              </Link>
            ) : (
              event.title
            )}
          </h2>
          <EventFacts event={event} now={now} />
        </section>

        {status !== "CANCELLED" && !past && (
          <>
            <section className="mt-8">
              <h2 className="heading text-xl">Save this page</h2>
              <p className="mt-1 mb-4 text-muted">
                We don’t send emails, so this private link is how you check or cancel your place.
              </p>
              <CopyButton text={absolute(`/registration/${code}`)}>Copy link</CopyButton>
            </section>
            <div className="mt-8 flex flex-wrap items-start gap-3">
              {live && (
                <a className="button-quiet" href={`/events/${event.slug}/calendar.ics`} download>
                  <Icon name="calendar" />
                  Add to calendar
                </a>
              )}
              <CancelForm code={code} />
            </div>
          </>
        )}
        {status === "CANCELLED" && live && !past && (
          <Link className="button mt-8" href={`/events/${event.slug}#register`}>
            Register again
          </Link>
        )}
      </div>
    </Page>
  );
}
