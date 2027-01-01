# ApiTracker

ApiTracker is a full-stack monitor for HTTP APIs. It records uptime, p95 latency, and JSON contract regressions, then turns consecutive failures into incidents and a public status page.

## Features

- Personal accounts with signup, login, and a 3-step onboarding wizard
- Isolated workspaces: each user only sees their own monitors, checks, and incidents
- Monitor CRUD with method, headers, JSON body, expected status, latency SLA, interval, tags, and pause/resume
- JSON contract assertions: path equals, exists, type, regex, array length, plus status and response-time rules
- Manual **Run now** checks and a `CRON_SECRET`-protected scheduled endpoint
- SSRF guard that resolves DNS and blocks private, loopback, link-local, and metadata addresses
- Automatic incidents with acknowledge, postmortem notes, and manual resolve
- Public status page at `/status/[slug]` with 90-day uptime bars
- Dashboard KPIs, uptime strips, latency charts, status-code donut, and SLA heatmap
- Reliability advisor and plain-English quick add, computed only from the signed-in user's data
- Account settings, JSON export, reset, and delete

## Screenshots

Dashboard in dark theme:

![Dashboard dark](docs/screenshots/dashboard-dark.png)

Dashboard in light theme:

![Dashboard light](docs/screenshots/dashboard-light.png)

Monitor detail with check log and assertion diffs:

![Monitor detail](docs/screenshots/monitor-detail.png)

Incident list:

![Incidents](docs/screenshots/incidents.png)

Public status page:

![Status page](docs/screenshots/status-page.png)

Onboarding wizard:

![Onboarding](docs/screenshots/onboarding.png)

## Architecture

The Next.js App Router serves the UI and route handlers. Auth.js credentials sessions identify the current user. Prisma maps users, monitors, assertions, checks, and incidents onto Postgres. Check execution lives in `lib/checker.ts`: it applies the SSRF guard, enforces a timeout, evaluates assertions, stores per-rule diffs, and advances the incident state machine. Dashboard math for uptime and percentiles lives in `lib/metrics.ts`. The advisor and quick-add parser are local functions with no external services.

Scheduled checks hit `/api/cron/checks` with `Authorization: Bearer $CRON_SECRET`. Vercel Cron is declared in `vercel.json`.

## Tech stack

- Next.js App Router, TypeScript, Tailwind CSS
- Prisma and Postgres (`DATABASE_URL`, falling back to `POSTGRES_PRISMA_URL`)
- Auth.js credentials provider with bcrypt
- Recharts, Zod
- Vitest and Playwright
- GitHub Actions for lint, typecheck, unit/API tests, production build, and Playwright against Postgres

## Local setup

1. Start Postgres and create a database.
2. Copy `.env.example` to `.env` and set `DATABASE_URL`, `AUTH_SECRET`, and `CRON_SECRET`.
3. Install dependencies and apply migrations:

```bash
npm install
npx prisma migrate deploy
npx tsx prisma/seed.ts
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

On Vercel, `npm run vercel-build` runs `prisma migrate deploy`, the demo seed, and `next build`.

## Testing

Unit tests cover the SSRF guard, assertion evaluator, p95/uptime math, quick-add parser, and incident state machine. API tests confirm one account cannot read another account's monitors. Playwright covers signup and onboarding, monitor creation, the demo dashboard, and the public status page.

```bash
npm test
npm run test:e2e
```

CI runs lint, typecheck, unit and API tests, the production build, and Playwright against a Postgres service.

## Demo credentials

- Email: `demo@apitracker.app`
- Password: `Demo@1234`
- Public status page: `/status/demo`

The seed only creates or refreshes the demo user and that user's monitors, checks, and incidents.
