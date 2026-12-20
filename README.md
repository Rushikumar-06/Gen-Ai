# GenAI Club website

The club's public site and its admin, built with Next.js, Neon Postgres, Prisma, Auth.js and Cloudinary. The scope and decisions of the first version are in [docs/phase-1-plan.md](docs/phase-1-plan.md).

- **Site:** a home page with the next event, articles, updates, events, projects, team, contact, search, RSS, sitemap, share images and calendar files.
- **Events:** each event uses a form on this site, a link to another site, or no registration. The site form handles seats, a waitlist and a private link to check or cancel a place.
- **Admin:** content, attendees with CSV export, inbox and images for editors. Owners also get categories, settings, people and the activity log.

Every word on the site comes from the admin: page text, menu, home sections, categories and colors are all in Settings and Categories.

Posts without a picture show a stock photo until someone uploads one. [docs/photos.md](docs/photos.md) lists them and their sources. The colors, type and background lines are in `app/globals.css`; the moving ribbon is in `lib/ribbon.ts`, with still copies in `public/ribbon.webp` and `public/ribbon-strip.webp`.

The entrance and scroll animations use GSAP and live in `components/motion.tsx`. Add `data-enter="lines"` to a heading or paragraph to reveal it line by line, and `className="rise"` to a grid to bring its items in on scroll. Page changes use React's `ViewTransition`, styled in `app/globals.css`. Everything stays still for visitors who ask their device for reduced motion.

## Run it locally

You need Node 24 and a Postgres database: a Neon development branch, or Docker:

```bash
docker run -d --name genai-club-db -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=genai_club -p 127.0.0.1:5433:5432 postgres:17-alpine
```

```bash
npm install
cp .env.example .env
npm run db:migrate
npm run db:sample
npm run dev
```

Fill in `.env` before migrating. Generate `AUTH_SECRET` with `openssl rand -base64 33`. `db:sample` is optional and refuses to run against a database that isn't local.

## Admin accounts

Create the first owner from the command line:

```bash
read -rs ADMIN_PASSWORD && export ADMIN_PASSWORD
ADMIN_EMAIL="person@example.com" ADMIN_NAME="Their name" npm run admin:save
```

Passwords need at least 12 characters. The command writes to the database in `DATABASE_URL`. Running it again for the same email resets that password, which helps if every owner is locked out.

After that, owners invite people and reset passwords in the admin under People. The site sends no email: copy the one-time link and send it yourself. Invites last three days and reset links one day.

## Deploy to Vercel

1. Create a Neon production branch and a Cloudinary account.
2. Add every variable from `.env.example` to the Vercel project. `DATABASE_URL` is the pooled URL and `DIRECT_URL` the direct one. Set `SITE_URL` to the public address, such as `https://club.example`; links in RSS, the sitemap, share previews and invites use it.
3. Run `npm run db:deploy` with the production `DIRECT_URL` before each release that adds a migration.
4. Add the first admin with the command above, using the production `DATABASE_URL`.

5. Before opening registration, write the privacy policy in Settings. The page and its links appear once it has text.

Point an uptime monitor at `/api/health`. It returns 503 when the database is unreachable.

Anywhere other than Vercel, also set `AUTH_TRUST_HOST=true` and put a proxy in front that overwrites `X-Forwarded-For`. The limits on sign-in, registration and contact use that address.

## Checks

```bash
npm test
npm run typecheck
npm run lint
npm run build
```
