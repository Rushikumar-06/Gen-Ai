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
    | "datetime"
    | "image"
    | "checkbox";
  required?: boolean;
  help?: string;
  options?: Record<string, string>;
  onlyFor?: RegMode[];
  side?: boolean;
  more?: boolean;
};

const slug: Field = {
  name: "slug",
  label: "Page address",
  type: "text",
  help: "Leave empty to create it from the title. Changing it later breaks links people have shared.",
  more: true,
};

export const FIELDS: Record<Kind, Field[]> = {
  articles: [
    { name: "title", label: "Title", type: "text", required: true },
    { name: "description", label: "Short description", type: "textarea", required: true, help: "Shown on the article list and in search results." },
    { name: "body", label: "Article", type: "markdown", required: true },
    { name: "categoryId", label: "Category", type: "category", required: true, side: true },
    { name: "author", label: "Author", type: "text", required: true, side: true },
    { name: "coverUrl", label: "Cover image", type: "image", side: true },
    slug,
  ],
  updates: [
    { name: "title", label: "Title", type: "text", required: true },
    { name: "description", label: "Short description", type: "textarea", required: true },
    { name: "categoryId", label: "Category", type: "category", required: true, side: true },
    { name: "source", label: "Source", type: "text", required: true, help: "Who published it, for example Devfolio or Kaggle." },
    { name: "externalUrl", label: "Link", type: "url", required: true },
    { name: "deadline", label: "Deadline", type: "datetime", help: "India time. Leave empty if there isn't one.", side: true },
    { name: "isFeatured", label: "Feature this at the top of the updates page", type: "checkbox", side: true },
  ],
  events: [
    { name: "title", label: "Name", type: "text", required: true },
    { name: "description", label: "Description", type: "textarea", required: true },
    { name: "categoryId", label: "Type", type: "category", required: true, side: true },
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
    { name: "photoUrl", label: "Photo", type: "image", side: true },
    { name: "linkedinUrl", label: "LinkedIn", type: "url" },
    { name: "githubUrl", label: "GitHub", type: "url", more: true },
    { name: "websiteUrl", label: "Website", type: "url", more: true },
    { name: "position", label: "Order on the page", type: "number", help: "Lower numbers come first.", side: true },
  ],
};

export const HOME_SECTIONS = {
  articles: "Latest articles",
  deadlines: "Open deadlines",
  projects: "Built by members",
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
  primaryLabel: "See events",
  primaryHref: "/events",
  secondaryLabel: "Read articles",
  secondaryHref: "/blog",
  heroEvent: true,
  announcementOn: false,
  announcementText: "",
  announcementHref: "",
  articlesIntro: "Tutorials, technical write-ups and research notes from club members.",
  updatesIntro: "Hackathons, competitions, GenAI news and opportunities worth your time.",
  eventsIntro: "Hackathons, workshops and seminars run by the club.",
  projectsIntro: "Things club members have built.",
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
    { label: "Articles", href: "/blog", visible: true },
    { label: "Updates", href: "/updates", visible: true },
    { label: "Events", href: "/events", visible: true },
    { label: "Projects", href: "/projects", visible: true },
    { label: "About", href: "/about", visible: true },
  ],
};
export type SiteSettings = typeof DEFAULT_SETTINGS;

export function withDefaults(saved: Partial<SiteSettings> | null | undefined): SiteSettings {
  const merged = { ...DEFAULT_SETTINGS, ...saved };
  const known = merged.home.filter(({ id }) => id in HOME_SECTIONS);
  const missing = DEFAULT_SETTINGS.home.filter(({ id }) => !known.some((section) => section.id === id));
  return { ...merged, home: [...known, ...missing] };
}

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
