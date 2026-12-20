import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { EventFacts, EventView } from "@/components/event";
import { Icon } from "@/components/icon";
import { RegisterForm } from "@/components/public-forms";
import { Share } from "@/components/share";
import { JsonLd, Page } from "@/components/ui";
import { googleCalendarUrl } from "@/lib/calendar";
import { getEvent, getSettings } from "@/lib/queries";
import { seats } from "@/lib/registration";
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
  const [settings, places] = await Promise.all([getSettings(), seats(event)]);
  const url = absolute(`/events/${event.slug}`);
  const past = isPastEvent(event, now);
  const open = event.regMode !== "NONE" && registrationState(event, now) === "OPEN";
  const full = places !== null && places.left === 0;
  const form = open && event.regMode === "SITE" && (!full || places.waitlist);

  const facts = (
    <>
      <EventFacts event={event} now={now} />
      {form ? (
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
      <div className="columns">
        <div className="column">
          <EventView event={event} now={now}>
            <div className="panel mt-6 grid gap-6 lg:hidden">{facts}</div>
          </EventView>
          {form && (
            <section id="register" className="panel max-w-[46rem] scroll-mt-20 sm:p-8">
              <h2 className="title text-3xl">{full ? "Join the waitlist" : "Register"}</h2>
              <p className="mt-2 mb-6 text-muted">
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
              <RegisterForm eventId={event.id} question={event.regQuestion} waitlisted={full} />
            </section>
          )}
        </div>
        <aside className="grid gap-8 max-lg:hidden lg:sticky lg:top-9">
          <div className="panel grid gap-6">{facts}</div>
          {!past && (
            <div>
              <h2 className="mb-2 font-semibold">Add to your calendar</h2>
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
          <div>
            <Share url={url} title={event.title} />
          </div>
        </aside>
        <div className="grid gap-8 lg:hidden">
          {!past && (
            <a className="button-quiet justify-self-start" href={`/events/${event.slug}/calendar.ics`} download>
              <Icon name="calendar" />
              Add to calendar
            </a>
          )}
          <Share url={url} title={event.title} />
        </div>
      </div>
    </Page>
  );
}
