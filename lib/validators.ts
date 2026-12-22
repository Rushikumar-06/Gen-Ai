import { z } from "zod";
import { needsBranch, STAFF_ROLES, type Role, type StaffRole } from "./access.ts";
import {
  ENTRY_KINDS,
  HOME_SECTIONS,
  REG_MODES,
  REG_STATUSES,
  REPORT_REASONS,
  SOCIALS,
  type Kind,
} from "./content.ts";
import { fromInputValue } from "./rules.ts";

z.config({ jitless: true });

const required = (label: string, max: number) =>
  z
    .string(`${label} is required.`)
    .trim()
    .min(1, `${label} is required.`)
    .max(max, `Keep this under ${max} characters.`);

const optional = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Keep this under ${max} characters.`)
    .transform((value) => value || null);

const link = z
  .string()
  .trim()
  .max(2000, "This link is too long.")
  .pipe(z.url({ protocol: /^https?$/, error: "Enter a full link starting with https://" }));

const optionalLink = z.union([
  z
    .string()
    .trim()
    .length(0)
    .transform(() => null),
  link,
]);

const image = z
  .string()
  .regex(/^(https:\/\/res\.cloudinary\.com\/\S+)?$/, "Upload the image here instead of pasting a link.")
  .transform((value) => value || null);

const dateTime = (message: string) =>
  z
    .string(message)
    .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/, message)
    .transform(fromInputValue)
    .refine((date) => !Number.isNaN(date.getTime()), message);

const optionalDateTime = z.union([
  z.literal("").transform(() => null),
  dateTime("Enter a valid date and time."),
]);

const choice = <T extends Record<string, unknown>>(options: T) =>
  z.enum(Object.keys(options) as [keyof T & string], "Choose an option.");

const slug = z
  .string()
  .trim()
  .max(80, "Keep this under 80 characters.")
  .regex(/^([a-z0-9]+(-[a-z0-9]+)*)?$/, "Use lowercase letters, numbers and single hyphens.");

const category = z.string("Choose an option.").min(1, "Choose an option.").max(50);

const branch = z
  .string()
  .max(50)
  .default("")
  .transform((value) => value || null);

export const schemas = {
  articles: z.object({
    title: required("Title", 150),
    description: required("Short description", 300),
    body: required("Article", 100_000),
    categoryId: category,
    author: required("Author", 100),
    branchId: branch,
    coverUrl: image,
    slug,
  }),
  updates: z.object({
    title: required("Title", 150),
    description: required("Short description", 500),
    categoryId: category,
    source: optional(100),
    externalUrl: optionalLink,
    branchId: branch,
    deadline: optionalDateTime,
    isFeatured: z.boolean(),
  }),
  events: z
    .object({
      title: required("Name", 150),
      description: required("Description", 5000),
      categoryId: category,
      branchId: branch,
      startAt: dateTime("Enter when the event starts."),
      endAt: optionalDateTime,
      venue: required("Venue or online link", 300),
      eligibility: optional(2000),
      requirements: optional(2000),
      regMode: choice(REG_MODES),
      regStatus: choice(REG_STATUSES),
      registrationUrl: optionalLink,
      capacity: z
        .string()
        .trim()
        .regex(/^([1-9]\d{0,4})?$/, "Enter a whole number from 1 to 99999, or leave this empty.")
        .transform((value) => (value ? Number(value) : null)),
      waitlist: z.boolean(),
      regQuestion: optional(200),
      posterUrl: image,
      slug,
    })
    .refine((event) => !event.endAt || event.endAt > event.startAt, {
      path: ["endAt"],
      error: "The end must be after the start.",
    })
    .refine((event) => event.regMode !== "LINK" || event.regStatus !== "OPEN" || event.registrationUrl, {
      path: ["registrationUrl"],
      error: "Add a registration link, or set registration to Closed.",
    }),
  projects: z.object({
    title: required("Name", 150),
    description: required("Short description", 300),
    builders: required("Built by", 300),
    branchId: branch,
    body: optional(100_000),
    coverUrl: image,
    demoUrl: optionalLink,
    repoUrl: optionalLink,
    slug,
  }),
  members: z.object({
    name: required("Name", 100),
    role: required("Role", 100),
    bio: optional(600),
    branchId: branch,
    photoUrl: image,
    linkedinUrl: optionalLink,
    githubUrl: optionalLink,
    websiteUrl: optionalLink,
    position: z
      .string()
      .trim()
      .regex(/^\d{0,4}$/, "Enter a whole number up to 9999.")
      .transform(Number),
  }),
} satisfies Record<Kind, z.ZodType>;

const text = (max: number) => z.string().trim().max(max, `Keep this under ${max} characters.`);

const address = text(2000).refine(
  (value) => value === "" || /^\/(?![/\\])\S*$/.test(value) || /^https?:\/\/[^\s/]\S*$/.test(value),
  "Enter a page such as /events, or a full link starting with https://",
);

const webLink = text(2000).refine(
  (value) => value === "" || link.safeParse(value).success,
  "Enter a full link starting with https://",
);

const imageAddress = z
  .string()
  .regex(/^(https:\/\/res\.cloudinary\.com\/\S+)?$/, "Upload the image here instead of pasting a link.");

const socials = Object.fromEntries(Object.keys(SOCIALS).map((name) => [name, webLink])) as Record<
  keyof typeof SOCIALS,
  typeof webLink
>;

export const settingsSchema = z
  .object({
    name: required("Club name", 60),
    college: text(100),
    description: required("Description", 300),
    logoUrl: imageAddress,
    shareImageUrl: imageAddress,
    headline: required("Headline", 120),
    intro: required("Introduction", 500),
    primaryLabel: text(40),
    primaryHref: address,
    secondaryLabel: text(40),
    secondaryHref: address,
    heroEvent: z.boolean(),
    announcementOn: z.boolean(),
    announcementText: text(160),
    announcementHref: address,
    articlesIntro: text(300),
    updatesIntro: text(300),
    eventsIntro: text(300),
    projectsIntro: text(300),
    discussionsIntro: text(300),
    studentsIntro: text(300),
    branchesIntro: text(300),
    contactIntro: text(300),
    about: text(50_000),
    privacy: text(50_000),
    footerText: text(300),
    email: text(200).refine(
      (value) => value === "" || z.email().safeParse(value).success,
      "Enter a full email address.",
    ),
    ...socials,
    home: z
      .array(
        z.object({
          id: choice(HOME_SECTIONS),
          title: required("Section title", 80),
          visible: z.boolean(),
        }),
      )
      .max(Object.keys(HOME_SECTIONS).length)
      .refine((items) => new Set(items.map(({ id }) => id)).size === items.length),
    menu: z
      .array(
        z.object({
          label: required("Link text", 30),
          href: address.refine((value) => value !== "", "Enter where this link goes."),
          visible: z.boolean(),
        }),
      )
      .max(12, "Use at most 12 menu links."),
  })
  .refine((value) => !value.announcementOn || value.announcementText, {
    path: ["announcementText"],
    error: "Write the announcement, or turn it off.",
  })
  .refine((value) => !value.primaryLabel || value.primaryHref, {
    path: ["primaryHref"],
    error: "Enter where the main button goes.",
  })
  .refine((value) => !value.secondaryLabel || value.secondaryHref, {
    path: ["secondaryHref"],
    error: "Enter where the second button goes.",
  });

export const categorySchema = z.object({ name: required("Name", 40) });

const email = z
  .string("Email is required.")
  .trim()
  .toLowerCase()
  .max(200, "Keep this under 200 characters.")
  .pipe(z.email("Enter a full email address."));

export const registrationSchema = (question: string | null) =>
  z.object({
    name: required("Name", 100),
    email,
    phone: optional(20).refine(
      (value) => value === null || /^\+?[\d\s()-]{7,20}$/.test(value),
      "Enter a phone number, or leave this empty.",
    ),
    course: optional(100),
    answer: question ? required("An answer", 500) : z.unknown().optional().transform(() => null),
  });

export const messageSchema = z.object({
  name: required("Name", 100),
  email,
  body: required("Message", 4000),
});

export const passwordSchema = z
  .string()
  .min(6, "Use at least 6 characters.")
  .refine((value) => new TextEncoder().encode(value).length <= 72, "Use a shorter password.");

export const nameSchema = z.object({ name: required("Name", 100) });

const STAFF_ROLE_NAMES = Object.keys(STAFF_ROLES) as StaffRole[];
const hasBranch = ({ role, branchId }: { role: Role; branchId: string | null }) => !needsBranch(role) || branchId !== null;
const branchMissing = { path: ["branchId"], error: "Choose a branch for this role." };

export const inviteSchema = nameSchema
  .extend({ email, role: choice(STAFF_ROLES), branchId: branch })
  .refine(hasBranch, branchMissing);

export const placementSchema = z
  .object({ role: z.enum([...STAFF_ROLE_NAMES, "STUDENT"]), branchId: branch, canInvite: z.boolean().default(true) })
  .refine(hasBranch, branchMissing);

const ownBranch = z.string("Choose your branch.").min(1, "Choose your branch.").max(50);

export const signUpSchema = nameSchema
  .extend({ email, password: passwordSchema, again: z.string().default(""), branchId: ownBranch })
  .refine(({ password, again }) => password === again, {
    path: ["again"],
    error: "The two passwords don’t match.",
    when: ({ value }) => passwordSchema.safeParse((value as { password?: unknown }).password).success,
  });

export const detailsSchema = nameSchema.extend({ branchId: ownBranch });

export const branchSchema = z.object({ name: required("Name", 60), description: optional(300) });

export const submissionSchemas = {
  article: schemas.articles
    .pick({ title: true, description: true, body: true, categoryId: true })
    .extend({ coverUrl: image.default(null) }),
  project: schemas.projects.pick({
    title: true,
    description: true,
    builders: true,
    body: true,
    coverUrl: true,
    demoUrl: true,
    repoUrl: true,
  }),
  opportunity: schemas.updates
    .pick({ title: true, description: true, categoryId: true, deadline: true })
    .extend({ source: required("Source", 100), externalUrl: link }),
};

export const noteSchema = required("A note", 1000);

const linkOn = (site: string, name: string) =>
  webLink.refine((value) => {
    if (!value) return true;
    const host = URL.parse(value)?.hostname ?? "";
    return host === site || host.endsWith(`.${site}`);
  }, `Enter your ${name} link.`);

export const profileSchema = z.object({
  handle: slug.max(40, "Keep this under 40 characters."),
  headline: optional(100),
  bio: optional(1500),
  skills: z
    .string()
    .max(1000, "That’s too long. Keep to your best 20 skills.")
    .transform((value) => {
      const seen = new Map(
        value
          .split(",")
          .map((skill) => skill.trim())
          .filter(Boolean)
          .map((skill) => [skill.toLowerCase(), skill]),
      );
      return [...seen.values()];
    })
    .pipe(z.array(z.string().max(30, "Keep each skill under 30 characters.")).max(20, "Keep to your best 20 skills.")),
  githubUrl: linkOn("github.com", "GitHub").transform((value) => value || null),
  linkedinUrl: linkOn("linkedin.com", "LinkedIn").transform((value) => value || null),
  websiteUrl: optionalLink,
  entries: z
    .array(
      z.object({
        kind: choice(ENTRY_KINDS),
        title: required("Title", 120),
        detail: text(500),
        url: webLink,
        when: text(40),
      }),
    )
    .max(40, "Keep to 40 entries."),
});

export const threadSchema = z.object({ title: required("Title", 150), body: required("Your post", 5000) });
export const replySchema = z.object({ body: required("Your reply", 5000) });
export const reportSchema = z.object({ reason: choice(REPORT_REASONS) });

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email()),
  password: z.string().min(1).max(200),
});
