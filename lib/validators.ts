import { z } from "zod";
import {
  ARTICLE_CATEGORIES,
  EVENT_TYPES,
  REG_STATUSES,
  UPDATE_CATEGORIES,
  type Kind,
} from "./content.ts";
import { fromInputValue } from "./rules.ts";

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

const choice = <T extends Record<string, string>>(options: T) =>
  z.enum(Object.keys(options) as [keyof T & string], "Choose an option.");

const slug = z
  .string()
  .trim()
  .max(80, "Keep this under 80 characters.")
  .regex(/^([a-z0-9]+(-[a-z0-9]+)*)?$/, "Use lowercase letters, numbers and single hyphens.");

export const schemas = {
  articles: z.object({
    title: required("Title", 150),
    description: required("Short description", 300),
    body: required("Article", 100_000),
    category: choice(ARTICLE_CATEGORIES),
    author: required("Author", 100),
    coverUrl: image,
    slug,
  }),
  updates: z.object({
    title: required("Title", 150),
    description: required("Short description", 500),
    category: choice(UPDATE_CATEGORIES),
    source: required("Source", 100),
    externalUrl: link,
    deadline: optionalDateTime,
    isFeatured: z.boolean(),
  }),
  events: z
    .object({
      title: required("Name", 150),
      description: required("Description", 5000),
      type: choice(EVENT_TYPES),
      startAt: dateTime("Enter when the event starts."),
      endAt: optionalDateTime,
      venue: required("Venue or online link", 300),
      eligibility: optional(2000),
      requirements: optional(2000),
      regStatus: choice(REG_STATUSES),
      registrationUrl: optionalLink,
      posterUrl: image,
      slug,
    })
    .refine((event) => !event.endAt || event.endAt > event.startAt, {
      path: ["endAt"],
      error: "The end must be after the start.",
    })
    .refine((event) => event.regStatus !== "OPEN" || event.registrationUrl, {
      path: ["registrationUrl"],
      error: "Add a registration link, or set registration to Closed.",
    }),
} satisfies Record<Kind, z.ZodType>;

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email()),
  password: z.string().min(1).max(200),
});
