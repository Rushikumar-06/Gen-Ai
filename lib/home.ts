import "server-only";
import type { HomeSection } from "./content";
import { getSettings, listArticles, listEvents, listMembers, listProjects, nextDeadlines } from "./queries";

export async function getHome(now: Date) {
  const [settings, events, deadlines, articles, projects, members] = await Promise.all([
    getSettings(),
    listEvents({ past: false, page: 1, now }),
    nextDeadlines(now),
    listArticles({ query: "", page: 1 }),
    listProjects(4),
    listMembers(8),
  ]);
  const filled: Record<HomeSection, boolean> = {
    event: events.items.length > 0,
    deadlines: deadlines.length > 0,
    articles: articles.items.length > 0,
    projects: projects.length > 0,
    team: members.length > 0,
  };
  return {
    settings,
    events: events.items,
    deadlines,
    articles: articles.items,
    projects,
    members,
    sections: settings.home.filter(({ id, visible }) => visible && filled[id]),
  };
}
export type Home = Awaited<ReturnType<typeof getHome>>;
