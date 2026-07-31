# Task Board — Backend

REST API for a team task management app: authenticated users create projects, add members, and manage tasks on a per-project Kanban board.

## Tech stack

- **Runtime**: Node.js 22, TypeScript (strict)
- **Framework**: Express 5
- **Database**: PostgreSQL 16
- **ORM**: Prisma 7 (`prisma-client` generator + `@prisma/adapter-pg` driver adapter)
- **Validation**: Zod 4
- **Auth**: Custom dual-secret JWT — see [Authentication](#authentication) below
- **Testing**: Vitest + Supertest
- **Docs**: Swagger / OpenAPI, served at `/api/docs`

## Architecture

Modules-based structure — each domain is self-contained under `src/modules/<domain>/`:

```
src/
├── config/          env validation, JWT, logger, security (CORS/Helmet), Swagger spec
├── lib/              Prisma client singleton, event bus
├── middlewares/       authenticate, authorize, validate, error handler, not-found
├── modules/
│   ├── auth/           register, login, email verification, refresh, forgot/reset password
│   ├── users/           admin user management
│   ├── projects/        CRUD + membership
│   ├── tasks/            CRUD + status transitions + filtering
│   └── mail/             verification/reset email sending
├── utils/              ApiError, catchAsync, password hashing, OTP/token generation
├── routes/              /api/v1 router aggregation
├── app.ts               Express app (no listen — testable via supertest)
└── server.ts             listen() + graceful shutdown
```

Each module follows `*.routes.ts → *.controller.ts → *.service.ts` (+ `*.validation.ts` for Zod schemas). Services never touch `req`/`res`.

## Data model

4 entities — see `prisma/schema.prisma` and `../documentation/erd.png`:

- **User** — name, email (unique), hashed password, role (`ADMIN` | `MEMBER`), `isVerified`
- **Project** — name, description (no status, no owner field)
- **ProjectMember** — join table (`userId`, `projectId`), composite PK — the only way a user relates to a project
- **Task** — title, description, status (`TODO`/`IN_PROGRESS`/`DONE`), priority (`LOW`/`MEDIUM`/`HIGH`), dueDate, creator, assignee

**Design decision:** project creation and membership management are **Admin-only**. The task spec doesn't say who creates projects; since only Admins can add/remove members, allowing a Member to create a project would produce a project no one can staff. Documented here rather than left implicit.

## Authentication

Not a standard `Bearer` scheme. Every protected request sends:

```
Authorization: <ROLE> <accessToken>
```

where `<ROLE>` is literally `ADMIN` or `MEMBER` — it selects which of two signing secrets (`JWT_SECRET_ADMIN` / `JWT_SECRET_MEMBER`) verifies the token. Every login/verify/refresh response includes a `scheme` field telling the caller which prefix to use. Access tokens are short-lived (~15m); refresh tokens are opaque, stored hashed, and rotate on every use. Full flow — including email verification (link-based) and the 3-step OTP forgot-password flow — is documented in `../documentation/API.md`.

## Setup

### 1. Start Postgres

```bash
docker compose -f docker-compose-local.dev up -d
```

### 2. Configure environment

```bash
cp .env.example .env
```

| Variable | Required | Notes |
|---|---|---|
| `NODE_ENV` | no | `development` (default) / `production` / `test` |
| `PORT` | no | default `3000` |
| `DATABASE_URL` | yes | matches `docker-compose-local.dev` by default |
| `FRONTEND_URL` | yes | used to build verification/reset links; comma-separate for multiple origins in production |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` | yes | the account `npm run db:seed` creates/updates |
| `JWT_SECRET_ADMIN` / `JWT_SECRET_MEMBER` | yes | **must be different**, 32+ chars each |
| `JWT_ACCESS_EXPIRES_IN` / `JWT_REFRESH_EXPIRES_IN` | no | default `15m` / `7d` |
| `SMTP_*` | no | leave blank in dev — emails are logged via the event bus instead of actually sent (see `src/modules/mail`) |
| `OTP_EXPIRES_IN_MINUTES` / `RESET_TOKEN_EXPIRES_IN_MINUTES` | no | default `10` / `15` |

### 3. Install, migrate, seed

```bash
npm install
npm run migrate:dev      # applies prisma/migrations, generates the client
npm run db:seed          # creates Admin + a demo Member/Project/Task
```

### 4. Run

```bash
npm run dev               # tsx watch, http://localhost:3000
```

## Test credentials (from `npm run db:seed`)

| Role | Email | Password |
|---|---|---|
| Admin | value of `ADMIN_EMAIL` in your `.env` | value of `ADMIN_PASSWORD` in your `.env` |
| Member | `member@example.com` | `demo1234` |

The seed also creates one demo project ("Demo Project") with both accounts as members and one demo task, so both roles have something to look at immediately after login.

## API documentation

Interactive Swagger UI: **`http://localhost:3000/api/docs`** once the server is running.
Full written reference (every endpoint, request/response shapes, status codes): [`../documentation/API.md`](../documentation/API.md).

## Testing

```bash
npm test
```

27 tests across `tests/projects.test.ts` and `tests/tasks.test.ts`, covering role-based access control, membership-scoped visibility (404-not-403 on inaccessible resources), assignee/project-membership validation, pagination, and creator/assignee/admin permission boundaries on task mutation.

## Other scripts

| Command | Purpose |
|---|---|
| `npm run build` | `tsc` → `dist/` |
| `npm start` | run the compiled build |
| `npm run migrate:deploy` | apply migrations without prompting (CI/production) |
| `npm run migrate:status` | check pending migrations |
| `npm run db:reset` | drop, recreate, re-migrate, re-seed — destructive, local dev only |

## Docker

`Dockerfile` builds a production image (multi-stage: deps → prisma generate + build → slim runtime, non-root user). `docker-compose-local.dev` currently provisions **Postgres only**, for running the API with `npm run dev` against a local container. There is no combined app+db compose file yet — see the root README for current status.
