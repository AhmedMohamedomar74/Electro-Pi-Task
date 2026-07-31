# Task Board

A team task management app: authenticated users create projects, add members, and manage tasks on a per-project Kanban board. Built for a Full-Stack Node.js technical assessment (see [`documentation/Full_Stack_NodeJS_Technical_Task_2_Days.docx.pdf`](documentation/Full_Stack_NodeJS_Technical_Task_2_Days.docx.pdf) for the original brief).

## Stack

| Layer | Tech |
|---|---|
| Backend | Node.js 22, TypeScript, Express 5, PostgreSQL 16, Prisma 7, Zod 4 |
| Frontend | Next.js (App Router), TypeScript, Tailwind CSS 4 |
| Auth | Custom dual-secret JWT (`Authorization: <ROLE> <token>` — not standard Bearer) |
| Testing | Vitest + Supertest — 27 tests |
| Docs | Swagger/OpenAPI at `/api/docs` |

## Structure

```
.
├── backend/                              Express API — see backend/README.md
├── frontend/                              Next.js client — see frontend/README.md
├── documentation/
│   ├── API.md                              full endpoint/request/response reference
│   ├── erd.png                              entity-relationship diagram
│   ├── stitch-prompts.md                    design brief used to generate the UI screens
│   └── Full_Stack_...pdf                    original task brief
├── design-system/task-board/MASTER.md      design tokens (colors, type, spacing)
└── stitch_task_board_productivity_app/     AI-generated screen references (screen.png + code.html per screen)
```

## Quick start

```bash
# 1. Backend
cd backend
docker compose -f docker-compose-local.dev up -d
cp .env.example .env        # fill in JWT secrets, ADMIN_EMAIL/PASSWORD
npm install
npm run migrate:dev
npm run db:seed
npm run dev                  # http://localhost:3000

# 2. Frontend (separate terminal)
cd frontend
cp .env.example .env
npm install
npm run dev                  # http://localhost:3001 (or 3000 if the backend isn't already on it)
```

Full setup details, environment variable tables, and test credentials are in [`backend/README.md`](backend/README.md) and [`frontend/README.md`](frontend/README.md) — this file is an index, not a duplicate.

## Data model

4 entities: **User** (role: `ADMIN`/`MEMBER`), **Project**, **ProjectMember** (join table — the only way a user relates to a project), **Task** (status: `TODO`/`IN_PROGRESS`/`DONE`, priority: `LOW`/`MEDIUM`/`HIGH`). See [`documentation/erd.png`](documentation/erd.png).

**Key assumption** (undocumented in the brief, decided explicitly): project creation and membership management are Admin-only, since only Admins can staff a project — a Member-created project would otherwise have no way to gain members. See `backend/README.md`'s Architecture section.

## Testing

```bash
cd backend && npm test
```

27 tests covering role-based access control, membership-scoped 404s (never leaking existence of inaccessible resources), assignee/membership validation, pagination, and creator/assignee/admin permission boundaries.

## Submission checklist status

| Item | Status |
|---|---|
| Auth (register/login, hashed passwords, protected routes, 2 roles) | ✅ |
| Projects CRUD + membership management | ✅ |
| Tasks CRUD, 3 statuses, filtering by status/priority/assignee | ✅ |
| Frontend: auth screens, project list/board, forms w/ validation, loading/empty/error states, responsive | ✅ |
| Centralized error handling, env-var config, migrations, seed data | ✅ |
| 5+ automated tests | ✅ (27) |
| README, `.env.example`, API docs, test credentials | ✅ |
| **Bonus** — Swagger/OpenAPI docs | ✅ (`/api/docs`) |
| **Bonus** — Docker Compose for app + database together | ⚠️ partial — `docker-compose-local.dev` provisions Postgres only for local dev; no combined app+db compose file yet |
| **Bonus** — pagination/sorting/search | ⚠️ partial — pagination and creation-date sorting exist; no `search` query param |
| **Bonus** — real-time updates, audit log | not attempted — out of scope for this pass |
| Deployment / live URL | not deployed |
