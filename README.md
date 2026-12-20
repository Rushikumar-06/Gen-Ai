# GenAI Club website

Public site (articles, updates, events) and an admin dashboard, built with Next.js, Neon Postgres, Prisma, Auth.js and Cloudinary. The scope and decisions are in [docs/phase-1-plan.md](docs/phase-1-plan.md).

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

## Add an admin or reset a password

```bash
read -rs ADMIN_PASSWORD && export ADMIN_PASSWORD
ADMIN_EMAIL="person@example.com" ADMIN_NAME="Their name" npm run admin:save
```

Passwords need at least 12 characters. The command writes to the database in `DATABASE_URL`.

## Deploy to Vercel

1. Create a Neon production branch and a Cloudinary account.
2. Add every variable from `.env.example` to the Vercel project. `DATABASE_URL` is the pooled URL and `DIRECT_URL` the direct one.
3. Run `npm run db:deploy` with the production `DIRECT_URL` before each release that adds a migration.
4. Add the first admin with the command above, using the production `DATABASE_URL`.

Anywhere other than Vercel, also set `AUTH_TRUST_HOST=true`.

## Checks

```bash
npm test
npm run typecheck
npm run lint
npm run build
```
