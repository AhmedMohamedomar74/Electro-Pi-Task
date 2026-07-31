# Task Board — Frontend

Next.js (App Router) + TypeScript + Tailwind CSS 4 client for the Task Board API.

Full component/routing conventions and the screen-by-screen implementation rules live in [`AGENTS.md`](./AGENTS.md) — that file is the source of truth for how this app is structured; this README only covers running it.

## Setup

Backend must be running first — see [`../backend/README.md`](../backend/README.md).

```bash
cp .env.example .env
npm install
npm run dev          # http://localhost:3000 (or the next free port, e.g. 3001, if the backend already holds 3000)
```

| Variable | Notes |
|---|---|
| `NEXT_PUBLIC_API_BASE_URL` | backend API base, e.g. `http://localhost:3000/api/v1` |

## Test credentials

Same accounts as the backend seed — see [`../backend/README.md#test-credentials`](../backend/README.md#test-credentials): an Admin account (from your `.env`) and `member@example.com` / `demo1234`.

## Routes

| Route | Auth | Notes |
|---|---|---|
| `/login`, `/register`, `/verify-email`, `/forgot-password` | public | full auth flow incl. link-based email verification and 3-step OTP reset |
| `/projects` | any logged-in user | list; Admin sees create/edit/delete |
| `/projects/[id]` | project members / Admin | header, members, Kanban board, filters |
| `/my-tasks` | any logged-in user | tasks assigned to the current user, across all their projects |
| `/users` | Admin only | user management, redirects Members away |

## Scripts

| Command | Purpose |
|---|---|
| `npm run dev` | start dev server |
| `npm run build` | production build |
| `npm start` | run the production build |
| `npm run lint` | ESLint |
| `npx tsc --noEmit` | type-check without emitting |

## Design source

Screens were generated with Google Stitch (`../stitch_task_board_productivity_app/`) and audited against the backend API — several generated screens contained hallucinated elements (fake nav items, fake stats, a non-existent sharing feature, etc.) that were identified and stripped; see `AGENTS.md` §1's screen trust table for the full per-screen audit, and `../documentation/stitch-prompts.md` for the original design brief. Design tokens (colors, type, spacing) are documented in `AGENTS.md` §11.
