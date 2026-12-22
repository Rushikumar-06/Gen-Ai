export const KINDS = ["articles", "updates", "events", "projects", "members"] as const;
export type Kind = (typeof KINDS)[number];

export const KIND_LABELS: Record<Kind, { one: string; many: string }> = {
  articles: { one: "article", many: "Articles" },
  updates: { one: "update", many: "Updates" },
  events: { one: "event", many: "Events" },
  projects: { one: "project", many: "Projects" },
  members: { one: "team member", many: "Team" },
};

export const CATEGORY_KINDS = {
  ARTICLE: "Article categories",
  UPDATE: "Update categories",
  EVENT: "Event types",
};
export type CategoryKind = keyof typeof CATEGORY_KINDS;

export const CATEGORY_KIND_OF: Partial<Record<Kind, CategoryKind>> = {
  articles: "ARTICLE",
  updates: "UPDATE",
  events: "EVENT",
};

export const COLORS = {
  blue: { label: "Violet", light: "#533afd", dark: "#a99eff" },
  green: { label: "Green", light: "#0b7350", dark: "#6fdcb0" },
  yellow: { label: "Gold", light: "#855800", dark: "#f2c14e" },
  orange: { label: "Orange", light: "#b23c06", dark: "#ffa782" },
  red: { label: "Pink", light: "#c01f6a", dark: "#ff8fc0" },
  gray: { label: "Gray", light: "#59637f", dark: "#a7b1d0" },
};

export function colorOf(name: string) {
  const { light, dark } = COLORS[name as keyof typeof COLORS] ?? COLORS.gray;
  return `light-dark(${light}, ${dark})`;
}

export const STRANDS = {
  azure: { label: "Blue", hex: "#2f80ff" },
  magenta: { label: "Magenta", hex: "#e23fd8" },
  orange: { label: "Orange", hex: "#ff8a1f" },
  indigo: { label: "Violet", hex: "#533afd" },
  coral: { label: "Coral", hex: "#ff5148" },
  purple: { label: "Purple", hex: "#a13df0" },
  gold: { label: "Gold", hex: "#e5a000" },
  rose: { label: "Rose", hex: "#ff3f7f" },
};
export function strandOf(name?: string | null) {
  const hex = STRANDS[name as keyof typeof STRANDS]?.hex;
  return hex ? `light-dark(${hex}, color-mix(in oklab, ${hex} 78%, white))` : "var(--control)";
}

export const ANNOUNCEMENT = "announcement";

export const REG_STATUSES = {
  OPEN: "Open",
  CLOSED: "Closed",
  COMPLETED: "Completed",
};

export const REG_MODES = {
  NONE: "No registration",
  SITE: "Form on this site",
  LINK: "Link to another site",
};

export type RegMode = keyof typeof REG_MODES;

export type Field = {
  name: string;
  label: string;
  type:
    | "text"
    | "url"
    | "number"
    | "textarea"
    | "markdown"
    | "select"
    | "category"
    | "branch"
    | "datetime"
    | "image"
    | "checkbox";
  required?: boolean;
  help?: string;
  options?: Record<string, string>;
  empty?: string;
  onlyFor?: RegMode[];
  side?: boolean;
  more?: boolean;
  plain?: boolean;
};

const slug: Field = {
  name: "slug",
  label: "Page address",
  type: "text",
  help: "Leave empty to create it from the title. Changing it later breaks links people have shared.",
  more: true,
};

const branch: Field = {
  name: "branchId",
  label: "Branch",
  type: "branch",
  empty: "All branches",
  help: "All branches means everyone sees it as club-wide.",
  side: true,
};

export const FIELDS: Record<Kind, Field[]> = {
  articles: [
    { name: "title", label: "Title", type: "text", required: true },
    { name: "description", label: "Short description", type: "textarea", required: true, help: "Shown on the article list and in search results." },
    { name: "body", label: "Article", type: "markdown", required: true },
    { name: "categoryId", label: "Category", type: "category", required: true, side: true },
    { name: "author", label: "Author", type: "text", required: true, side: true },
    branch,
    { name: "coverUrl", label: "Cover image", type: "image", side: true },
    slug,
  ],
  updates: [
    { name: "title", label: "Title", type: "text", required: true },
    { name: "description", label: "Short description", type: "textarea", required: true },
    { name: "categoryId", label: "Category", type: "category", required: true, side: true },
    { name: "source", label: "Source", type: "text", help: "Who published it, for example Devfolio or Kaggle. Leave empty for the club’s own announcements." },
    { name: "externalUrl", label: "Link", type: "url" },
    branch,
    { name: "deadline", label: "Deadline", type: "datetime", help: "India time. Leave empty if there isn't one.", side: true },
    { name: "isFeatured", label: "Feature this at the top of the updates page", type: "checkbox", side: true },
  ],
  events: [
    { name: "title", label: "Name", type: "text", required: true },
    { name: "description", label: "Description", type: "textarea", required: true },
    { name: "categoryId", label: "Type", type: "category", required: true, side: true },
    branch,
    { name: "startAt", label: "Starts", type: "datetime", required: true, help: "India time." },
    { name: "endAt", label: "Ends", type: "datetime", help: "India time. If empty, the event moves to Past the day after it starts." },
    { name: "venue", label: "Venue or online link", type: "text", required: true },
    { name: "eligibility", label: "Who can take part", type: "textarea", more: true },
    { name: "requirements", label: "What to bring or know", type: "textarea", more: true },
    { name: "regMode", label: "How people register", type: "select", required: true, options: REG_MODES, side: true },
    { name: "regStatus", label: "Registration status", type: "select", required: true, options: REG_STATUSES, onlyFor: ["SITE", "LINK"], side: true },
    { name: "registrationUrl", label: "Registration link", type: "url", help: "Needed while registration is open.", onlyFor: ["LINK"], side: true },
    { name: "capacity", label: "Seats", type: "number", help: "Leave empty for no limit.", onlyFor: ["SITE"], side: true },
    { name: "waitlist", label: "Keep a waitlist when the seats are full", type: "checkbox", onlyFor: ["SITE"], side: true },
    { name: "regQuestion", label: "Extra question on the form", type: "text", help: "For example: Which team are you in?", onlyFor: ["SITE"], more: true },
    { name: "posterUrl", label: "Poster", type: "image", side: true },
    slug,
  ],
  projects: [
    { name: "title", label: "Name", type: "text", required: true },
    { name: "description", label: "Short description", type: "textarea", required: true },
    { name: "builders", label: "Built by", type: "text", required: true, help: "Names separated by commas.", side: true },
    branch,
    { name: "body", label: "Full write-up", type: "markdown" },
    { name: "coverUrl", label: "Screenshot or photo", type: "image", side: true },
    { name: "demoUrl", label: "Live demo", type: "url", side: true },
    { name: "repoUrl", label: "Source code", type: "url", side: true },
    slug,
  ],
  members: [
    { name: "name", label: "Name", type: "text", required: true },
    { name: "role", label: "Role in the club", type: "text", required: true },
    { name: "bio", label: "Short bio", type: "textarea" },
    branch,
    { name: "photoUrl", label: "Photo", type: "image", side: true },
    { name: "linkedinUrl", label: "LinkedIn", type: "url" },
    { name: "githubUrl", label: "GitHub", type: "url", more: true },
    { name: "websiteUrl", label: "Website", type: "url", more: true },
    { name: "position", label: "Order on the page", type: "number", help: "Lower numbers come first.", side: true },
  ],
};

export const HOME_SECTIONS = {
  events: "Coming up",
  branches: "One club, many branches",
  deadlines: "Open deadlines",
  articles: "Latest articles",
  discussions: "Discussions",
  projects: "Built by members",
  students: "Students",
  team: "The team",
};
export type HomeSection = keyof typeof HOME_SECTIONS;

export const SOCIALS = {
  instagram: "Instagram",
  linkedin: "LinkedIn",
  github: "GitHub",
  discord: "Discord",
  whatsapp: "WhatsApp",
  youtube: "YouTube",
  x: "X",
};

export const PAGES = {
  articles: { href: "/blog", label: "Articles" },
  updates: { href: "/updates", label: "Updates" },
  events: { href: "/events", label: "Events" },
  projects: { href: "/projects", label: "Projects" },
  discussions: { href: "/discussions", label: "Discussions" },
  students: { href: "/students", label: "Students" },
  branches: { href: "/branches", label: "Branches" },
  contact: { href: "/contact", label: "Contact" },
};
export type PageName = keyof typeof PAGES;

export const DEFAULT_SETTINGS = {
  name: "GenAI Club",
  description:
    "Tutorials, hackathon deadlines and events from a student club that learns generative AI by building with it.",
  logoUrl: "",
  shareImageUrl: "",
  headline: "Learn generative AI by building with it.",
  intro:
    "We’re a student club. We run hackathons and workshops, write up what we learn, and keep track of competitions worth entering.",
  primaryLabel: "Join your branch",
  primaryHref: "/sign-up",
  secondaryLabel: "See events",
  secondaryHref: "/events",
  heroEvent: true,
  announcementOn: false,
  announcementText: "",
  announcementHref: "",
  articlesIntro: "Tutorials, technical write-ups and research notes from club members.",
  updatesIntro: "Hackathons, competitions, GenAI news and opportunities worth your time.",
  eventsIntro: "Hackathons, workshops and seminars run by the club.",
  projectsIntro: "Things club members have built.",
  discussionsIntro: "Questions and answers about our articles, events and hackathons.",
  studentsIntro: "What club members are good at, and what they’ve made.",
  branchesIntro: "Every branch runs its own events and shares them with the whole club.",
  contactIntro: "Ask about joining, suggest an event, or tell us about something you’ve built.",
  about: "",
  privacy: "",
  footerText: "A student club for people who build with generative AI.",
  email: "",
  instagram: "",
  linkedin: "",
  github: "",
  discord: "",
  whatsapp: "",
  youtube: "",
  x: "",
  home: (Object.keys(HOME_SECTIONS) as HomeSection[]).map((id) => ({
    id,
    title: HOME_SECTIONS[id],
    visible: true,
  })),
  menu: [
    { label: "Events", href: "/events", visible: true },
    { label: "Updates", href: "/updates", visible: true },
    { label: "Articles", href: "/blog", visible: true },
    { label: "About", href: "/about", visible: true },
    { label: "Discussions", href: "/discussions", visible: true },
    { label: "Students", href: "/students", visible: true },
    { label: "Projects", href: "/projects", visible: true },
    { label: "Branches", href: "/branches", visible: true },
  ],
};
export type SiteSettings = typeof DEFAULT_SETTINGS;

export function withDefaults(saved: Partial<SiteSettings> | null | undefined): SiteSettings {
  const merged = { ...DEFAULT_SETTINGS, ...saved };
  const known = merged.home.filter(({ id }) => id in HOME_SECTIONS);
  const missing = DEFAULT_SETTINGS.home.filter(({ id }) => !known.some((section) => section.id === id));
  return { ...merged, home: [...known, ...missing] };
}

export const COMMUNITY_PAGES = ["/discussions", "/students", "/projects", "/branches"];

export const ENTRY_KINDS = {
  PROJECT: { one: "project", many: "Projects" },
  HACKATHON: { one: "hackathon", many: "Hackathons" },
  ACHIEVEMENT: { one: "achievement", many: "Achievements" },
  CERTIFICATION: { one: "certification", many: "Certifications" },
};
export type EntryKind = keyof typeof ENTRY_KINDS;
export type Entry = { kind: EntryKind; title: string; detail: string; url: string; when: string };

export const SUBMIT_KINDS = {
  article: { kind: "articles", title: "Write an article", note: "A tutorial, a write-up or research notes" },
  opportunity: { kind: "updates", title: "Share an opportunity", note: "A hackathon, internship or programme worth a look" },
} as const;
export type SubmitKind = keyof typeof SUBMIT_KINDS;

const pick = (kind: Kind, names: string[], changes: Partial<Record<string, Partial<Field>>> = {}) =>
  names.map((name): Field => ({ ...FIELDS[kind].find((field) => field.name === name)!, side: false, ...changes[name] }));

export const SUBMIT_FIELDS: Record<SubmitKind, Field[]> = {
  article: pick("articles", ["title", "categoryId", "description", "body"], { body: { plain: true } }),
  opportunity: pick("updates", ["title", "categoryId", "description", "source", "externalUrl", "deadline"], {
    source: { required: true, help: "Who runs it, for example Devfolio or Kaggle." },
    externalUrl: { required: true, help: "The page where people can apply or read more." },
  }),
};

export const REVIEW_STATUSES = {
  SUBMITTED: "Waiting for review",
  CHANGES: "Changes requested",
  REJECTED: "Not accepted",
};

export const REPORT_REASONS = {
  SPAM: "Spam or advertising",
  RUDE: "Rude or abusive",
  PRIVATE: "Shares someone’s private details",
  OFFTOPIC: "Has nothing to do with the topic",
};

export const SETTINGS_TABS = {
  club: "Club",
  home: "Home page",
  pages: "Pages",
  menu: "Menu",
  contact: "Contact",
};
export type SettingsTab = keyof typeof SETTINGS_TABS;

export const SETTINGS_FIELDS: { tab: SettingsTab; title: string; help?: string; fields: Field[] }[] = [
  {
    tab: "club",
    title: "Club",
    fields: [
      { name: "name", label: "Club name", type: "text", required: true },
      { name: "description", label: "Description for search results", type: "textarea", required: true },
      { name: "logoUrl", label: "Logo", type: "image", help: "Without one, the site shows the club name." },
      { name: "shareImageUrl", label: "Share image", type: "image", help: "Shown when a page without its own image is shared. 1200 by 630 works best. Without one, it shows your headline." },
    ],
  },
  {
    tab: "home",
    title: "Top of the home page",
    fields: [
      { name: "headline", label: "Headline", type: "text", required: true },
      { name: "intro", label: "Introduction", type: "textarea", required: true },
      { name: "primaryLabel", label: "Main button text", type: "text" },
      { name: "primaryHref", label: "Main button link", type: "text", help: "A page such as /events, or a full https:// link." },
      { name: "secondaryLabel", label: "Second button text", type: "text" },
      { name: "secondaryHref", label: "Second button link", type: "text" },
      { name: "heroEvent", label: "Show the next event beside the headline", type: "checkbox" },
    ],
  },
  {
    tab: "home",
    title: "Announcement bar",
    fields: [
      { name: "announcementOn", label: "Show the announcement at the top of every page", type: "checkbox" },
      { name: "announcementText", label: "Announcement", type: "text" },
      { name: "announcementHref", label: "Announcement link", type: "text" },
    ],
  },
  {
    tab: "pages",
    title: "Pages",
    help: "Each line sits under the page’s title and shows in search results. Titles come from the menu below.",
    fields: [
      ...Object.entries(PAGES).map(([name, { label }]): Field => ({
        name: `${name}Intro`,
        label: `${label} page introduction`,
        type: "text",
      })),
      { name: "about", label: "About the club", type: "markdown" },
      { name: "privacy", label: "Privacy policy", type: "markdown" },
    ],
  },
  {
    tab: "contact",
    title: "Contact and footer",
    fields: [
      { name: "footerText", label: "Footer text", type: "text" },
      { name: "email", label: "Contact email", type: "text", help: "Shown publicly." },
      ...Object.entries(SOCIALS).map(([name, label]): Field => ({ name, label, type: "url" })),
    ],
  },
];
