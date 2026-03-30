# Spexs

Monorepo with:

- `apps/web`: Next.js 15 + React 19
- `apps/api`: NestJS + tRPC
- `packages/db`: Prisma + PostgreSQL
- `packages/shared`: shared Zod schemas and types

## Tech stack

### Backend (`apps/api`)

| Tool                                        | Purpose                                          |
| ------------------------------------------- | ------------------------------------------------ |
| [NestJS](https://nestjs.com)                | HTTP server framework and DI container           |
| [tRPC v11](https://trpc.io)                 | End-to-end typesafe API layer                    |
| [Prisma](https://www.prisma.io)             | ORM and database migrations                      |
| [PostgreSQL](https://www.postgresql.org)    | Primary database                                 |
| [Zod](https://zod.dev)                      | Runtime schema validation (shared with frontend) |
| [Resend](https://resend.com)                | Transactional email delivery                     |
| [PDFKit](https://pdfkit.org)                | PDF generation for daily summary reports         |
| [tsx](https://github.com/privatenumber/tsx) | TypeScript execution for dev and scripts         |

### Frontend (`apps/web`)

| Tool                                                  | Purpose                                                     |
| ----------------------------------------------------- | ----------------------------------------------------------- |
| [Next.js 15](https://nextjs.org)                      | React framework with App Router                             |
| [React 19](https://react.dev)                         | UI library                                                  |
| [tRPC React Query](https://trpc.io/docs/client/react) | Data fetching with full type inference                      |
| [TanStack Query v5](https://tanstack.com/query)       | Async state and cache management                            |
| [Radix UI](https://www.radix-ui.com)                  | Accessible headless UI primitives (Select, Checkbox, Label) |
| [React Flow / xyflow](https://reactflow.dev)          | Visual workflow builder canvas                              |
| [Sonner](https://sonner.emilkowal.ski)                | Toast notifications (system alerts + in-app toasts)         |
| [Zod](https://zod.dev)                                | Form and input validation                                   |
| [Tailwind CSS v4](https://tailwindcss.com)            | Utility-first CSS                                           |

### Shared packages

| Package        | Contents                                                             |
| -------------- | -------------------------------------------------------------------- |
| `@repo/shared` | Zod schemas and inferred TypeScript types shared between API and web |
| `@repo/db`     | Prisma client, generated types, and DB singleton                     |

### Tooling

| Tool                                           | Purpose                                  |
| ---------------------------------------------- | ---------------------------------------- |
| [pnpm](https://pnpm.io)                        | Monorepo package manager with workspaces |
| [TypeScript 5](https://www.typescriptlang.org) | Static typing across all packages        |
| [Vitest](https://vitest.dev)                   | Unit and integration testing             |
| [Testing Library](https://testing-library.com) | React component testing                  |
| [Prettier](https://prettier.io)                | Code formatting                          |
| [Docker](https://www.docker.com)               | Local PostgreSQL container               |

---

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
- Without Resend configured, the app works normally; only real email delivery is skipped.

### 3. Start PostgreSQL

```bash
pnpm db:up
```

### 4. Create the database tables

```bash
pnpm db:push
```

Regenerate the Prisma client manually if needed:

```bash
pnpm db:generate
```

### 5. Seed initial data

```bash
pnpm --filter @repo/db seed
```

The seed creates example metrics, workflows, and recipients. It deletes existing records before recreating them.

### 6. Start the app in development mode

```bash
pnpm dev
```

This generates and builds the shared packages, then starts both `apps/api` and `apps/web`.

## Local URLs

| URL                             | Description      |
| ------------------------------- | ---------------- |
| `http://localhost:3000`         | Web app          |
| `http://localhost:3001/health`  | API health check |
| `http://localhost:3001/trpc`    | tRPC endpoint    |
| `http://localhost:3000/metrics` | Metrics manager  |
| `http://localhost:3000/history` | Event history    |
| `http://localhost:3000/summary` | Daily summary    |

## Quick start

```bash
pnpm install
pnpm db:up
pnpm db:push
pnpm --filter @repo/db seed
pnpm dev
```

## Useful scripts

```bash
pnpm dev              # web + api in parallel
pnpm dev:api          # api only
pnpm dev:web          # web only
pnpm build            # full production build
pnpm test             # run all workspace tests
pnpm db:up            # start postgres container
pnpm db:down          # stop postgres container
pnpm db:push          # sync schema without migration
pnpm db:migrate       # create and run a migration
pnpm db:generate      # regenerate Prisma client
```

Run the daily summary manually:

```bash
pnpm --filter @repo/api summary:dev
```

## Project structure

```text
.
├── apps
│   ├── api          # NestJS + tRPC backend
│   └── web          # Next.js frontend
├── packages
│   ├── db           # Prisma schema and client
│   ├── shared       # Zod schemas shared across apps
│   └── trpc         # tRPC router type exports
├── docker-compose.yml
└── package.json
```

## Troubleshooting

**Web app cannot reach the API** — check that `pnpm dev` started the backend on port `3001`, that `NEXT_PUBLIC_API_URL` points to it, and that `CORS_ORIGIN` includes `http://localhost:3000`.

**Prisma cannot connect** — check that Docker is running, that `pnpm db:up` started Postgres, and that `DATABASE_URL` matches the container credentials.

**Metrics do not appear** — run the seed or create metrics manually at `/metrics`.

---

Made by [nhnvrr](https://github.com/nhnvrr/spexs-code) with Claude.
