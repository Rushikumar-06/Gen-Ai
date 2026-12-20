import type { Metadata } from "next";
import { Archivo } from "next/font/google";
import Image from "next/image";
import Link from "next/link";
import { SOCIALS, type HomeSection } from "@/lib/content";
import { getHome, type Home } from "@/lib/home";
import { formatDate, formatDateTime, formatDay, formatMonth, registrationState } from "@/lib/rules";
import { dayIndex, layoutSchedule, SCHEDULE_DAYS } from "@/lib/schedule";
import "./a.css";

const archivo = Archivo({ subsets: ["latin"], axes: ["wdth"], variable: "--font-a" });

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Design A", robots: { index: false } };

const DAY = 86_400_000;
const daysLeft = (date: Date, now: Date) => {
  const days = dayIndex(date, now);
  return days <= 0 ? "Today" : days === 1 ? "Tomorrow" : `${days} days`;
};

export default async function DesignA() {
  const now = new Date();
  const home = await getHome(now);
  const { settings } = home;
  const links = settings.menu.filter((link) => link.visible);
  const sections: Record<HomeSection, React.ReactNode> = {
    event: <NextEvent home={home} now={now} />,
    deadlines: <Deadlines home={home} now={now} />,
    articles: <Articles home={home} />,
    projects: <Projects home={home} />,
    team: <Team home={home} />,
  };

  return (
    <div className={`a ${archivo.variable}`}>
      <header className="a-wrap a-header">
        <Link href="/design/a" className="a-mark">
          {settings.name}
        </Link>
        <nav aria-label="Main" className="a-nav">
          {links.map((link) => (
            <Link key={link.href + link.label} href={link.href}>
              {link.label}
            </Link>
          ))}
        </nav>
        <details className="a-menu">
          <summary>Menu</summary>
          <nav aria-label="Main">
            {links.map((link) => (
              <Link key={link.href + link.label} href={link.href}>
                {link.label}
              </Link>
            ))}
          </nav>
        </details>
      </header>

      <main>
        <section className="a-wrap a-hero">
          <h1>{settings.headline}</h1>
          <div className="a-intro">
            <p>{settings.intro}</p>
            <div className="a-actions">
              {settings.primaryLabel && (
                <Link className="a-button" href={settings.primaryHref}>
                  {settings.primaryLabel}
                </Link>
              )}
              {settings.secondaryLabel && (
                <Link className="a-button a-button-quiet" href={settings.secondaryHref}>
                  {settings.secondaryLabel}
                </Link>
              )}
            </div>
          </div>
        </section>
        <Schedule home={home} now={now} />
        {home.sections.map(({ id, title }) => (
          <section key={id} className={`a-section a-${id}`}>
            <div className="a-wrap">
              <h2>{title}</h2>
              {sections[id]}
            </div>
          </section>
        ))}
      </main>

      <footer className="a-footer">
        <div className="a-wrap">
          <p className="a-footer-name" aria-hidden>
            {settings.name}
          </p>
          <div className="a-footer-row">
            <p>{settings.footerText}</p>
            <ul>
              {links.map((link) => (
                <li key={link.href + link.label}>
                  <Link href={link.href}>{link.label}</Link>
                </li>
              ))}
              {Object.entries(SOCIALS).map(([key, label]) => {
                const url = settings[key as keyof typeof SOCIALS];
                return (
                  url && (
                    <li key={key}>
                      <a href={url}>{label}</a>
                    </li>
                  )
                );
              })}
            </ul>
          </div>
        </div>
      </footer>
    </div>
  );
}

function Schedule({ home, now }: { home: Home; now: Date }) {
  const entries = [
    ...home.events.map((event) => ({
      id: event.id,
      kind: "event" as const,
      title: event.title,
      startAt: event.startAt,
      endAt: event.endAt,
      href: `/events/${event.slug}`,
    })),
    ...home.deadlines.map((update) => ({
      id: update.id,
      kind: "deadline" as const,
      title: update.title,
      startAt: update.deadline ?? now,
      endAt: null,
      href: update.externalUrl,
    })),
  ];
  const placed = layoutSchedule(entries, now, 9);
  if (!placed.length) return null;
  const days = Array.from({ length: SCHEDULE_DAYS }, (_, i) => new Date(now.getTime() + i * DAY));
  const lanes = Math.max(...placed.map(({ lane }) => lane)) + 1;

  return (
    <section className="a-wrap a-schedule" aria-labelledby="schedule">
      <div className="a-schedule-head">
        <h2 id="schedule">The next four weeks</h2>
        <p className="a-key">
          <span className="a-key-event">Event</span>
          <span className="a-key-deadline">Deadline</span>
        </p>
      </div>
      <div className="a-grid" style={{ "--lanes": lanes } as React.CSSProperties}>
        {days.map((day, i) => {
          const weekend = [0, 6].includes(new Date(day.getTime() + 19_800_000).getUTCDay());
          return (
            <span
              key={i}
              aria-hidden
              className={`a-day ${weekend ? "a-weekend" : ""} ${i === 0 ? "a-today" : ""}`}
              style={{ gridColumn: i + 1 }}
            >
              <b>{formatDay(day)}</b>
              {(i === 0 || formatDay(day) === "1") && <i>{formatMonth(day)}</i>}
            </span>
          );
        })}
        <ol>
          {placed.map(({ item, from, to, start, end, lane, flip }, i) => (
            <li
              key={item.id}
              className={`a-item a-item-${item.kind} ${flip ? "a-flip" : ""}`}
              style={
                {
                  gridColumn: `${start + 1} / ${end + 1}`,
                  gridRow: lane + 2,
                  "--size": (to - from + 1) / (end - start),
                  "--gap": (from - start) / (end - start),
                  "--i": i,
                } as React.CSSProperties
              }
            >
              <a href={item.href}>
                <span className="a-bar" />
                <span className="a-item-title">{item.title}</span>
                <span className="a-item-date">
                  {item.kind === "deadline" ? "Closes " : ""}
                  <time dateTime={item.startAt.toISOString()}>{formatDate(item.startAt)}</time>
                </span>
              </a>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

function NextEvent({ home, now }: { home: Home; now: Date }) {
  const event = home.events.find(({ startAt }) => startAt > now) ?? home.events[0];
  const open = registrationState(event, now) === "OPEN" && event.regMode !== "NONE";
  return (
    <div className="a-event-body">
      <time dateTime={event.startAt.toISOString()} className="a-event-date">
        <b>{formatDay(event.startAt)}</b>
        <span>{formatMonth(event.startAt)}</span>
      </time>
      <div>
        <h3>
          <Link href={`/events/${event.slug}`}>{event.title}</Link>
        </h3>
        <p>{event.description.split("\n")[0]}</p>
        <p className="a-event-where">
          {formatDateTime(event.startAt)}
          <br />
          {/^https?:/.test(event.venue) ? "Online" : event.venue}
        </p>
        <Link className="a-button" href={`/events/${event.slug}`}>
          {open ? "See details and register" : "See details"}
        </Link>
      </div>
    </div>
  );
}

function Deadlines({ home, now }: { home: Home; now: Date }) {
  return (
    <ul className="a-deadline-list">
      {home.deadlines.map((update) => (
        <li key={update.id}>
          <a href={update.externalUrl} target="_blank" rel="noopener noreferrer">
            <strong>{daysLeft(update.deadline ?? now, now)}</strong>
            <span>
              <span className="a-row-title">{update.title}</span>
              <span className="a-muted">
                {update.category.name}, from {update.source}
              </span>
            </span>
            <time dateTime={update.deadline?.toISOString()}>{update.deadline && formatDateTime(update.deadline)}</time>
          </a>
        </li>
      ))}
    </ul>
  );
}

function Articles({ home }: { home: Home }) {
  const [lead, ...rest] = home.articles.slice(0, 4);
  return (
    <div className="a-articles-body">
      <article className="a-lead">
        {lead.coverUrl && <Image src={lead.coverUrl} alt="" width={1200} height={750} />}
        <h3>
          <Link href={`/blog/${lead.slug}`}>{lead.title}</Link>
        </h3>
        <p>{lead.description}</p>
        <p className="a-muted">
          {lead.category.name}. By {lead.author}
          {lead.publishedAt && `, ${formatDate(lead.publishedAt)}`}
        </p>
      </article>
      <ul>
        {rest.map((article) => (
          <li key={article.id}>
            <h3 className="a-row-title">
              <Link href={`/blog/${article.slug}`}>{article.title}</Link>
            </h3>
            <p className="a-muted">
              {article.category.name}. By {article.author}
            </p>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Projects({ home }: { home: Home }) {
  return (
    <ul className="a-project-list">
      {home.projects.map((project) => (
        <li key={project.id}>
          {project.coverUrl && <Image src={project.coverUrl} alt="" width={800} height={500} />}
          <h3>{project.title}</h3>
          <p>{project.description}</p>
          <p className="a-muted">Built by {project.builders}</p>
        </li>
      ))}
    </ul>
  );
}

function Team({ home }: { home: Home }) {
  return (
    <ul className="a-team-list">
      {home.members.map((member) => (
        <li key={member.id}>
          {member.photoUrl && <Image src={member.photoUrl} alt="" width={400} height={400} />}
          <h3>{member.name}</h3>
          <p className="a-muted">{member.role}</p>
        </li>
      ))}
    </ul>
  );
}
