# GenAI Club website: Phase 1 plan

Phase 1 delivers a public club website with three content areas and a login-protected admin dashboard, so authorized members can publish content from day one.

## Features

### Articles
- `/blog`: grid with title, short description, cover, author and date; keyword search; category filter (AI/ML, Web Dev, Cybersecurity, Other); pagination.
- `/blog/[slug]`: reading layout and related articles.

### Updates
- `/updates`: feed with title, short description, source, date and external link.
- Category tabs (Hackathons, Competitions, GenAI, News, Opportunities), a Featured strip, and a "Closing soon" badge when a deadline is within 7 days.

### Events
- `/events`: Upcoming and Past tabs, split automatically.
- `/events/[slug]`: name, description, date and time, venue or online link, eligibility, requirements, poster and registration link.
- Registration shows Open, Closed or Completed. The register button works only while it is Open.

### Admin dashboard
- `/admin`, behind a login: articles, updates and events, with draft and published counts.
- Create, edit, preview, publish, unpublish and delete.
- Preview shows the saved item, drafts included, in the public layout.
- Validated forms with messages on success or error. Published content appears immediately.

## Stack

| Layer | Choice |
| --- | --- |
| App | Next.js App Router, TypeScript, Tailwind |
| Database | Neon Postgres: pooled URL for the app, direct URL for migrations |
| ORM | Prisma |
| Images | Cloudinary, with only the URL stored |
| Login | Auth.js with email and password (bcrypt); admins added by script |
| Validation | Zod and React Hook Form, one schema for the form and the server |
| Editor | Markdown with preview |
| Hosting | Vercel |

## Decisions

| Topic | Approach |
| --- | --- |
| Published-only access | Public pages read only through `lib/queries.ts`, which always filters on Published. |
| Admin protection | `proxy.ts` guards `/admin/*`; every admin read, write and upload checks the session and the Admin table again. |
| Sessions | Signed cookies, so no Auth.js tables are needed. |
| Past events | An event is past once it ends. Without an end time, it is past the day after it starts. A past event always shows Completed. |
| Dates | Entered and shown in India time, set in `lib/rules.ts`. |
| Image upload | Goes through `/api/upload`, which enforces 2 MB and checks that the file is a JPG, PNG or WebP. |
| Freshness | Saving refreshes every cached page. Pages that depend on the current time render on each request. |
| Search | Case-insensitive match on title and description; move to Postgres full-text search if needed. |

## Acceptance checklist

- [ ] An admin can create, preview, publish, edit and delete articles, updates and events without touching code.
- [ ] Drafts never appear publicly; published items appear on the right page immediately.
- [ ] Required fields are validated, and the admin sees clear success or error messages.
- [ ] Articles can be searched by keyword and filtered by category; updates can be browsed by category.
- [ ] Featured updates are highlighted, and deadlines within 7 days show "Closing soon".
- [ ] Upcoming and past events are separated automatically and show Open, Closed or Completed.
- [ ] A logged-out visitor cannot open `/admin` or change any data.
- [ ] The site works on mobile and scores 90 or higher on Lighthouse for performance and accessibility.

## Open decisions

- Who the admins are, and their emails.
- Whether to switch to Google sign-in.
- Who keeps the updates feed current. Consider RSS import in Phase 2.

## Out of scope

Student accounts, comments, built-in registration forms and email newsletters.
