import type { Metadata } from "next";
import { Funnel_Sans, Gabarito } from "next/font/google";
import Image from "next/image";
import Link from "next/link";
import { SOCIALS, type HomeSection } from "@/lib/content";
import { getHome, type Home } from "@/lib/home";
import { formatDate, formatDateTime, formatDay, formatMonth } from "@/lib/rules";
import { dayIndex } from "@/lib/schedule";
import { ArcCover } from "./cover";
import { Headline } from "./headline";
import "./b.css";

const display = Gabarito({ subsets: ["latin"], variable: "--font-b-display" });
const sans = Funnel_Sans({ subsets: ["latin"], variable: "--font-b-sans" });

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Design B", robots: { index: false } };

export default async function DesignB() {
  const now = new Date();
  const home = await getHome(now);
  const { settings } = home;
  const links = settings.menu.filter((link) => link.visible);
  const sections: Record<HomeSection, React.ReactNode> = {
    event: <Events home={home} now={now} />,
    deadlines: <Deadlines home={home} now={now} />,
    articles: <Articles home={home} />,
    projects: <Projects home={home} />,
    team: <Team home={home} />,
  };

  return (
    <div className={`b ${display.variable} ${sans.variable}`}>
      <div className="b-top">
        <header className="b-wrap b-header">
          <Link href="/design/b" className="b-mark">
            {settings.name}
          </Link>
          <nav aria-label="Main" className="b-nav">
            {links.map((link) => (
              <Link key={link.href + link.label} href={link.href}>
                {link.label}
              </Link>
            ))}
          </nav>
          <details className="b-menu">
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
        <section className="b-wrap b-hero">
          <Headline text={settings.headline} />
          <div className="b-intro">
            <p>{settings.intro}</p>
            <div className="b-actions">
              {settings.primaryLabel && (
                <Link className="b-button" href={settings.primaryHref}>
                  {settings.primaryLabel}
                </Link>
              )}
              {settings.secondaryLabel && (
                <Link className="b-button b-button-quiet" href={settings.secondaryHref}>
                  {settings.secondaryLabel}
                </Link>
              )}
            </div>
          </div>
        </section>
      </div>

      <main>
        {home.sections.map(({ id, title }) => (
          <section key={id} className={`b-section b-${id}`}>
            <div className="b-wrap">
              <h2>{title}</h2>
              {sections[id]}
            </div>
          </section>
        ))}
      </main>

      <footer className="b-footer">
        <div className="b-wrap">
          <div>
            <p className="b-mark">{settings.name}</p>
            <p>{settings.footerText}</p>
          </div>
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
      </footer>
    </div>
  );
}

function Events({ home, now }: { home: Home; now: Date }) {
  const next = home.events.find(({ startAt }) => startAt > now) ?? home.events[0];
  const others = home.events.filter(({ id }) => id !== next.id).slice(0, 3);
  return (
    <div className="b-events">
      <Link href={`/events/${next.slug}`} className="b-feature">
        <time dateTime={next.startAt.toISOString()}>
          <b>{formatDay(next.startAt)}</b> {formatMonth(next.startAt)}
        </time>
        <span>
          <strong>{next.title}</strong>
          <span>{next.description.split("\n")[0]}</span>
          <span className="b-where">
            {formatDateTime(next.startAt)}, {/^https?:/.test(next.venue) ? "online" : next.venue}
          </span>
        </span>
      </Link>
      {others.length > 0 && (
        <ul>
          {others.map((event) => (
            <li key={event.id}>
              <Link href={`/events/${event.slug}`}>
                <strong>{event.title}</strong>
                <span>
                  {event.startAt <= now ? "On now" : formatDate(event.startAt)}, {event.category.name}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Deadlines({ home, now }: { home: Home; now: Date }) {
  return (
    <ul className="b-deadlines-list">
      {home.deadlines.map((update) => {
        const days = update.deadline ? dayIndex(update.deadline, now) : 0;
        return (
          <li key={update.id}>
            <a href={update.externalUrl} target="_blank" rel="noopener noreferrer">
              <span className="b-count">
                <b>{days}</b> {days === 1 ? "day left" : "days left"}
              </span>
              <span className="b-track" style={{ "--left": Math.min(1, days / 28) } as React.CSSProperties} />
              <strong>{update.title}</strong>
              <span>{update.deadline && formatDateTime(update.deadline)}</span>
            </a>
          </li>
        );
      })}
    </ul>
  );
}

function Articles({ home }: { home: Home }) {
  return (
    <ul className="b-cards">
      {home.articles.slice(0, 3).map((article) => (
        <li key={article.id}>
          <Link href={`/blog/${article.slug}`}>
            <span className="b-frame">
              {article.coverUrl ? (
                <Image src={article.coverUrl} alt="" width={800} height={500} />
              ) : (
                <ArcCover title={article.title} />
              )}
            </span>
            <strong>{article.title}</strong>
            <span>{article.description}</span>
            <span className="b-meta">
              {article.category.name}, by {article.author}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

function Projects({ home }: { home: Home }) {
  return (
    <ul className="b-projects-list">
      {home.projects.map((project) => (
        <li key={project.id}>
          {project.coverUrl && <Image src={project.coverUrl} alt="" width={800} height={500} />}
          <h3>{project.title}</h3>
          <p>{project.description}</p>
          <p className="b-meta">Built by {project.builders}</p>
        </li>
      ))}
    </ul>
  );
}

function Team({ home }: { home: Home }) {
  return (
    <ul className="b-team-list">
      {home.members.map((member) => (
        <li key={member.id}>
          {member.photoUrl ? (
            <Image src={member.photoUrl} alt="" width={160} height={160} />
          ) : (
            <span aria-hidden className="b-avatar">
              {member.name
                .split(/\s+/)
                .map((part) => part[0])
                .slice(0, 2)
                .join("")}
            </span>
          )}
          <span>
            <strong>{member.name}</strong>
            <span>{member.role}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}
