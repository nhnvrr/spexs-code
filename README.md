# spexs-tech-a

Monorepo with:

- `apps/web`: Next.js 15 + React 19
- `apps/api`: NestJS + tRPC
- `packages/db`: Prisma + PostgreSQL
- `packages/shared`: shared schemas and utilities

## Requirements

- Node.js `>= 20`
- pnpm `>= 9`
- Docker Desktop or Docker Engine

## Local setup

### 1. Install dependencies

```bash
pnpm install
```

### 2. Create the root `.env` file

Use this base content:

```bash
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/mydb?schema=public"
PORT=3001
CORS_ORIGIN=http://localhost:3000
NEXT_PUBLIC_API_URL=http://localhost:3001

# Optional: email via Resend
RESEND_API_KEY=
RESEND_FROM_EMAIL=onboarding@resend.dev
```

Notes:

- `apps/api` reads the root `.env`.
- `apps/web` uses `NEXT_PUBLIC_API_URL` to point to the backend.
- If you do not configure Resend, the project still works; only real email delivery is skipped.

### 3. Start PostgreSQL

```bash
pnpm db:up
```

This starts the container defined in `docker-compose.yml` and exposes Postgres on `localhost:5432`.

### 4. Create the database tables

For local development, the simplest path is:

```bash
pnpm db:push
```

If you need to regenerate the Prisma client manually, run:

```bash
pnpm db:generate
```

`db:generate` does not insert data; it only refreshes the Prisma client after schema changes or a clean install.

### 5. Seed initial data

```bash
pnpm --filter @repo/db seed
```

The current seed:

- creates example metrics with random values
- generates timestamps earlier than the current day
- creates example workflows and recipients

Important:

- the seed deletes metrics, workflows, and recipients before recreating them

### 6. Start the app in development mode

```bash
pnpm dev
```

This command:

- generates and builds the shared packages
- starts `apps/api`
- starts `apps/web`

## Local URLs

- Web: `http://localhost:3000`
- API health: `http://localhost:3001/health`
- API tRPC: `http://localhost:3001/trpc`
- Metrics UI: `http://localhost:3000/metrics`
- History UI: `http://localhost:3000/history`

## Quick start

If you want the shortest path from scratch:

```bash
pnpm install
pnpm db:up
pnpm db:push
pnpm --filter @repo/db seed
pnpm dev
```

## Useful scripts

```bash
pnpm dev         # web + api
pnpm dev:api     # api only
pnpm dev:web     # web only
pnpm build       # full build
pnpm test        # workspace tests
pnpm db:up       # start postgres
pnpm db:down     # stop postgres
pnpm db:push     # sync schema
pnpm db:generate # regenerate Prisma client
```

## Structure

```text
.
├── apps
│   ├── api
│   └── web
├── packages
│   ├── db
│   ├── shared
│   └── trpc
├── docs
├── docker-compose.yml
└── package.json
```

## Troubleshooting

### The web app cannot reach the API

Check:

- that `pnpm dev` started the backend on `http://localhost:3001`
- that `NEXT_PUBLIC_API_URL` points to that port
- that `CORS_ORIGIN` includes `http://localhost:3000`

### Prisma cannot connect

Check:

- that Docker is running
- that `pnpm db:up` started Postgres
- that `DATABASE_URL` matches the container port and credentials

### Metrics do not appear in the UI

Run the seed or create metrics manually in `/metrics`.
