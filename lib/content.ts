export const KINDS = ["articles", "updates", "events"] as const;
export type Kind = (typeof KINDS)[number];

export const KIND_LABELS: Record<Kind, { one: string; many: string }> = {
  articles: { one: "article", many: "Articles" },
  updates: { one: "update", many: "Updates" },
  events: { one: "event", many: "Events" },
};

export const ARTICLE_CATEGORIES = {
  AI_ML: "AI/ML",
  WEB_DEV: "Web Dev",
  CYBERSECURITY: "Cybersecurity",
  OTHER: "Other",
};

export const UPDATE_CATEGORIES = {
  HACKATHON: "Hackathons",
  COMPETITION: "Competitions",
  GENAI: "GenAI",
  NEWS: "News",
  OPPORTUNITY: "Opportunities",
};

export const EVENT_TYPES = {
  HACKATHON: "Hackathon",
  WORKSHOP: "Workshop",
  SEMINAR: "Seminar",
  OTHER: "Other",
};

export const REG_STATUSES = {
  OPEN: "Open",
  CLOSED: "Closed",
  COMPLETED: "Completed",
};

export const TINTS: Record<string, string> = {
  AI_ML: "bg-sky",
  WEB_DEV: "bg-mint",
  CYBERSECURITY: "bg-lilac",
  HACKATHON: "bg-peach",
  COMPETITION: "bg-lilac",
  GENAI: "bg-sky",
  NEWS: "bg-mint",
  OPPORTUNITY: "bg-yellow",
  WORKSHOP: "bg-sky",
  SEMINAR: "bg-mint",
  OTHER: "bg-pink",
};

export type Field = {
  name: string;
  label: string;
  type: "text" | "url" | "textarea" | "markdown" | "select" | "datetime" | "image" | "checkbox";
  required?: boolean;
  help?: string;
  options?: Record<string, string>;
};

const slug: Field = {
  name: "slug",
  label: "Page address",
  type: "text",
  help: "Leave empty to create it from the title. Changing it later breaks links people have shared.",
};

export const FIELDS: Record<Kind, Field[]> = {
  articles: [
    { name: "title", label: "Title", type: "text", required: true },
    { name: "description", label: "Short description", type: "textarea", required: true, help: "Shown on the article list and in search results." },
    { name: "body", label: "Article", type: "markdown", required: true },
    { name: "category", label: "Category", type: "select", required: true, options: ARTICLE_CATEGORIES },
    { name: "author", label: "Author", type: "text", required: true },
    { name: "coverUrl", label: "Cover image", type: "image" },
    slug,
  ],
  updates: [
    { name: "title", label: "Title", type: "text", required: true },
    { name: "description", label: "Short description", type: "textarea", required: true },
    { name: "category", label: "Category", type: "select", required: true, options: UPDATE_CATEGORIES },
    { name: "source", label: "Source", type: "text", required: true, help: "Who published it, for example Devfolio or Kaggle." },
    { name: "externalUrl", label: "Link", type: "url", required: true },
    { name: "deadline", label: "Deadline", type: "datetime", help: "India time. Leave empty if there isn't one." },
    { name: "isFeatured", label: "Feature this at the top of the updates page", type: "checkbox" },
  ],
  events: [
    { name: "title", label: "Name", type: "text", required: true },
    { name: "description", label: "Description", type: "textarea", required: true },
    { name: "type", label: "Type", type: "select", required: true, options: EVENT_TYPES },
    { name: "startAt", label: "Starts", type: "datetime", required: true, help: "India time." },
    { name: "endAt", label: "Ends", type: "datetime", help: "India time. If empty, the event moves to Past the day after it starts." },
    { name: "venue", label: "Venue or online link", type: "text", required: true },
    { name: "eligibility", label: "Who can take part", type: "textarea" },
    { name: "requirements", label: "What to bring or know", type: "textarea" },
    { name: "regStatus", label: "Registration", type: "select", required: true, options: REG_STATUSES },
    { name: "registrationUrl", label: "Registration link", type: "url", help: "Needed while registration is open." },
    { name: "posterUrl", label: "Poster", type: "image" },
    slug,
  ],
};
