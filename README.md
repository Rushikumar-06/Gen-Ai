# GenAI Club website

The club's public site and its admin, built with Next.js, Neon Postgres, Prisma, Auth.js and Cloudinary. The scope and decisions are in [docs/phase-1-plan.md](docs/phase-1-plan.md) and [docs/phase-2-plan.md](docs/phase-2-plan.md).

- **Site:** a home page with the next event, articles, updates, events, projects, team, contact, search, RSS, sitemap, share images and calendar files. Reading needs no account.
- **Branches:** a page for each branch, and a branch filter on every list. Content without a branch belongs to the whole club.
- **Students:** sign up with an email, a password and a branch. They can publish a profile, submit articles and opportunities for review, and start and answer discussions about articles, events and hackathons.
- **Events:** each event uses a form on this site, a link to another site, or no registration. The site form handles seats, a waitlist and a private link to check or cancel a place.
- **Admin:** content, submissions, reported posts, students, attendees with CSV export, images, staff, branches, categories, settings, inbox and an activity log. What each person sees depends on their role.

Page text, the menu, home sections, categories and branch colors come from the admin, under Settings, Categories and Branches.

Posts without a picture show a stock photo until someone uploads one. [docs/photos.md](docs/photos.md) lists them and their sources. The colors, type and background lines are in `app/globals.css`; the moving ribbon is in `lib/ribbon.ts`, with still copies in `public/ribbon.webp` and `public/ribbon-strip.webp`. Each branch has its own line color, and `lib/strands.ts` draws the lines on the home and branch pages.

The entrance and scroll animations use GSAP and live in `components/motion.tsx`. Add `data-enter="lines"` to a heading or paragraph to reveal it line by line, and `className="rise"` to a grid to bring its items in on scroll. Page changes use React's `ViewTransition`, styled in `app/globals.css`. Everything stays still for visitors who ask their device for reduced motion.

## Run it locally

You need Node 24 and a Postgres database: a Neon development branch, or Docker:

```bash
docker run -d --name genai-club-db -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=genai_club -p 127.0.0.1:5433:5432 postgres:17-alpine
```

```bash
npm install
cp .env.example .env.local
npm run db:migrate
npm run db:sample
npm run dev
```

Fill in `.env.local` before migrating. The database commands read `.env.local` first and then `.env`, as Next.js does. Generate `AUTH_SECRET` with `openssl rand -base64 33`.

`db:sample` is optional and refuses to run against a database that isn't local. It adds five branches, content, discussions and one test sign-in for each role, using the `TEST_` emails and `TEST_PASSWORD` from `.env.local`. Running it again puts the sample content back as it was.

## Roles

| Role | Looks after |
| --- | --- |
| Super Admin | Everything, including settings, branches, categories, the inbox and every person |
| Branch President | All content, events, attendees, submissions, discussions and students in one branch. Can invite Content Managers for it, unless a Super Admin turns that off |
| Content Manager | Articles, updates, submissions and discussions in one branch, or those for the whole club |
| Student | Their own profile, submissions, posts and event places |

The rules are in `lib/access.ts`, and every admin page, export and action uses them. Staff can also moderate posts about their branch's content, whichever branch the author is from.

## Staff accounts

Create the first Super Admin from the command line:

```bash
read -rs ADMIN_PASSWORD && export ADMIN_PASSWORD
ADMIN_EMAIL="person@example.com" ADMIN_NAME="Their name" npm run admin:save
```

Passwords need at least 12 characters. The command writes to the database in `DATABASE_URL`. Running it again for the same email resets that password, which helps if every Super Admin is locked out.

After that, Super Admins and presidents invite people and reset passwords in the admin under Staff and Students. The site sends no email: copy the one-time link and send it to the address on the account, never to another one. Invites last three days and reset links one day.

A student becomes staff only by opening an invite link, which sets a new password. Email addresses aren't verified at sign-up, so this keeps someone who signed up with another person's address from getting their access.

## Deploy to Vercel

1. Create a Neon production branch and a Cloudinary account.
2. Add every variable from `.env.example` to the Vercel project. `DATABASE_URL` is the pooled URL and `DIRECT_URL` the direct one. Set `SITE_URL` to the public address, such as `https://club.example`; links in RSS, the sitemap, share previews and invites use it.
3. Run `npm run db:deploy` with the production `DIRECT_URL` before each release that adds a migration.
4. Add the first Super Admin with the command above, using the production `DATABASE_URL`.
5. Write the privacy policy in Settings. The page and its links appear once it has text.
6. Add the branches in the admin. Student sign-up opens once there is at least one.

Point an uptime monitor at `/api/health`. It returns 503 when the database is unreachable.

Anywhere other than Vercel, also set `AUTH_TRUST_HOST=true` and put a proxy in front that overwrites `X-Forwarded-For`. The limits on sign-in, sign-up, registration and contact use that address.

### Upgrading from the first version

`npm run db:deploy` keeps every account, password and link. Owners become Super Admins. Editors become Content Managers for the whole club, so they no longer see events, attendees, projects, team or the inbox until a Super Admin gives them another role. Existing content belongs to the whole club until someone picks a branch for it. Deploy the new code right after the migration, because the old code can't read the renamed tables.

## Checks

```bash
npm test
npm run typecheck
npm run lint
npm run build
```
