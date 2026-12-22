import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Talk } from "@/components/discussion";
import { EventFacts, EventView } from "@/components/event";
import { Icon } from "@/components/icon";
import { RegisterForm } from "@/components/public-forms";
import { Share } from "@/components/share";
import { JsonLd, Page } from "@/components/ui";
import { googleCalendarUrl } from "@/lib/calendar";
import { listThreads } from "@/lib/discussions";
import { getPerson, signInHref } from "@/lib/person";
import { getEvent, getSettings } from "@/lib/queries";
import { myPlaces, seats } from "@/lib/registration";
import { isLink, isPastEvent, registrationState } from "@/lib/rules";
import { absolute } from "@/lib/site";

export async function generateMetadata({ params }: PageProps<"/events/[slug]">): Promise<Metadata> {
  const event = await getEvent((await params).slug);
  if (!event) return { title: "Page not found" };
  const { title, posterUrl, slug } = event;
  const description = event.description.slice(0, 160);
  return {
    title,
    description,
    alternates: { canonical: `/events/${slug}` },
    openGraph: { title, description, images: [posterUrl ?? `/og/events/${slug}`] },
  };
}

export default async function EventPage({ params }: PageProps<"/events/[slug]">) {
  const event = await getEvent((await params).slug);
  if (!event) notFound();
  const now = new Date();
  const [settings, places, person, threads] = await Promise.all([
    getSettings(),
    seats(event),
    getPerson(),
    listThreads({ about: "event", id: event.id, page: 1, take: 4 }),
  ]);
  const mine = (await myPlaces()).get(event.id);
  const url = absolute(`/events/${event.slug}`);
  const past = isPastEvent(event, now);
  const open = event.regMode !== "NONE" && registrationState(event, now) === "OPEN";
  const full = places !== null && places.left === 0;
  const form = !mine && open && event.regMode === "SITE" && (!full || places.waitlist);

  const facts = (
    <>
      <EventFacts event={event} now={now} />
      {mine && !past ? (
        <div className="grid gap-3">
          <p className={`flex items-center gap-2.5 font-semibold ${mine.status === "CONFIRMED" ? "text-good" : "text-hot"}`}>
            <Icon name={mine.status === "CONFIRMED" ? "check" : "clock"} />
            {mine.status === "CONFIRMED" ? "You have a seat" : "You’re on the waitlist"}
          </p>
          <Link className="button-quiet w-full" href={`/registration/${mine.code}`}>
            See or cancel your place
          </Link>
        </div>
      ) : form ? (
        <a className="button w-full" href="#register">
          {full ? "Join the waitlist" : "Register"}
        </a>
      ) : open && event.regMode === "LINK" && event.registrationUrl ? (
        <a className="button w-full" href={event.registrationUrl} target="_blank" rel="noopener noreferrer">
          Register
          <Icon name="external" className="size-4" />
          <span className="sr-only"> (opens in a new tab)</span>
        </a>
      ) : past || event.regMode !== "NONE" ? (
        <p className="font-semibold">
          {past ? "This event is over." : open ? "Every seat is taken." : "Registration is closed."}
        </p>
      ) : (
        <p className="font-semibold">No registration needed.</p>
      )}
    </>
  );

  return (
    <Page key={event.id}>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Event",
          name: event.title,
          description: event.description,
          startDate: event.startAt,
          endDate: event.endAt ?? undefined,
          eventStatus: "https://schema.org/EventScheduled",
          eventAttendanceMode: `https://schema.org/${isLink(event.venue) ? "Online" : "Offline"}EventAttendanceMode`,
          location: isLink(event.venue)
            ? { "@type": "VirtualLocation", url: event.venue }
            : { "@type": "Place", name: event.venue, address: event.venue },
          image: event.posterUrl ?? absolute(`/og/events/${event.slug}`),
          organizer: { "@type": "Organization", name: settings.name, url: absolute("/") },
        }}
      />
      <EventView
        event={event}
        now={now}
        aside={
          <aside className="grid gap-8">
            <div className="panel grid gap-6">{facts}</div>
            {!past && (
              <div>
                <h2 className="heading mb-3 text-lg">Add to your calendar</h2>
                <div className="flex flex-wrap gap-2">
                  <a
                    className="button-quiet px-4"
                    href={googleCalendarUrl(event, url)}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Google
                  </a>
                  <a className="button-quiet px-4" href={`/events/${event.slug}/calendar.ics`} download>
                    Apple or Outlook
                  </a>
                </div>
              </div>
            )}
          </aside>
        }
      >
        {form && (
          <section id="register" className="panel max-w-[46rem] scroll-mt-20 sm:p-8">
            <h2 className="title text-3xl">{full ? "Join the waitlist" : "Register"}</h2>
            <p className="mt-2 text-muted">
              {full
                ? "Every seat is taken. If someone cancels, the next person on the list gets the seat."
                : places
                  ? `${places.left} of ${places.capacity} ${places.capacity === 1 ? "seat" : "seats"} left.`
                  : "You’ll get a private link to check or cancel your place."}
              {settings.privacy && (
                <>
                  {" "}
                  <Link href="/privacy" className="link">
                    How we use your details
                  </Link>
                </>
              )}
            </p>
            {!person && (
              <p className="mt-1 text-muted">
                Have an account?{" "}
                <Link href={signInHref(`/events/${event.slug}#register`)} className="link">
                  Sign in
                </Link>{" "}
                first, so your place is saved there.
              </p>
            )}
            <div className="mt-6">
              <RegisterForm
                eventId={event.id}
                question={event.regQuestion}
                waitlisted={full}
                known={person && { name: person.name, email: person.email }}
              />
            </div>
          </section>
        )}
        <Share url={url} title={event.title} />
        <Talk
          about={`event:${event.id}`}
          threads={threads.items}
          total={threads.total}
          now={now}
          className="max-w-[46rem]"
        />
      </EventView>
    </Page>
  );
}
