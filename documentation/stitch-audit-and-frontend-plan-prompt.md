# Session Kickoff Prompt — Stitch Audit + Frontend Implementation Plan

Paste everything in the fenced block below as your first message in the new session.

```
I need two deliverables, in order. Do not start coding — this is an audit + planning session only.

## Context

This is a Node.js/TypeScript task management app ("Task Board") built for a technical assessment.
Repo root: /mnt/mnt2/Electro Pi Task

- Backend is already implemented (Express + TypeScript + PostgreSQL + Prisma). It is the SOURCE OF
  TRUTH for what the frontend can and cannot do. Read `documentation/API.md` in full before doing
  anything else — every endpoint, field, role rule, and status code it documents is real and
  implemented; anything NOT in that file does not exist in the backend.
- Data model: exactly 4 entities — User (id, name, email, hashedPassword, role: ADMIN|MEMBER,
  isVerified, timestamps), Project (id, name, description, timestamps — no status, no owner),
  ProjectMember (join table: userId, projectId — this is the ONLY way a user relates to a project),
  Task (id, projectId, title, description, status: TODO|IN_PROGRESS|DONE, priority: LOW|MEDIUM|HIGH,
  dueDate, creatorId, assigneeId, timestamps). See `documentation/erd.mmd` if present for the visual.
- Frontend stack decision already made: Next.js (App Router) + Tailwind CSS.
- A Stitch (Google's AI UI design tool) project already exists with 26 generated screens, connected
  via the `mcp__stitch__*` MCP tools (already configured — verify with `list_projects` or go
  straight to `get_project`/`list_screens`). Project title: "Task Board Productivity App",
  project ID: 13372162457555712956.

## Known problem — read before you start

The screens were generated iteratively and the AI tool repeatedly hallucinated features that are
NOT backed by the API: fake sidebar nav items (Dashboard, Team Tasks, Timeline, Settings — only
"Projects", "My Tasks", and "Users" [Admin-only] are real), a fabricated "Enterprise Plan" /
billing concept, a "Shared with Me" sharing feature (doesn't exist — access is only via
ProjectMember), an "Invite Team" email-invite flow (the real flow only adds an existing user by
ID), a notifications bell, fake dashboard stats (member growth %, active sprints, storage
capacity), fabricated user job titles, a human-readable "Project ID: PRJ-4923" format (real IDs
are UUIDs), binary checkbox task completion (real status has 3 states: TODO/IN_PROGRESS/DONE, a
checkbox can only represent 2), and fabricated footer/policy text (System Status, Security Policy,
password-history claims). Some of these were already caught and are documented in
`documentation/stitch-prompts.md` (the prompt sequence used to generate the screens, including
corrective prompts) — read it for background, but re-verify against the actual current screens
yourself rather than trusting that file's claims about what's "fixed", since some corrective edits
failed to apply (`edit_screens` timed out repeatedly on at least the "Team Management" screen).

## Deliverable 1 — Full screen audit

Call `list_screens` on project 13372162457555712956. For EVERY screen returned, fetch its
screenshot and HTML (the tool response gives download URLs — download and view the image), and
produce a table with columns: Screen title | Verdict (Clean / Minor issue / Needs rebuild) |
Specific extra details found that are not backed by `documentation/API.md` (name them precisely —
element name and why it's not backed, e.g. "sidebar item 'Timeline' — no timeline/gantt endpoint
or concept exists") | What a correct version of this screen should show instead.

Be exhaustive — every sidebar item, every top-bar element, every stat card, every field, every
button, every footer line. If a screen is genuinely clean, say so plainly rather than inventing a
nitpick.

## Deliverable 2 — Frontend implementation plan

Using ONLY the verified-clean screen content from Deliverable 1 (never the hallucinated parts) plus
`documentation/API.md` as the contract, produce a Next.js (App Router) + Tailwind implementation
plan covering:

- Route structure (e.g. `/login`, `/register`, `/verify-email`, `/forgot-password`, `/projects`,
  `/projects/[id]`, `/my-tasks`, `/users` [Admin-only guard]) mapped to the specific API endpoints
  each route/component calls, referencing exact paths and methods from API.md.
- Auth handling: the custom `Authorization: <ROLE> <token>` scheme (not standard Bearer — this is
  documented in API.md §1), token storage, refresh-on-401 behavior, role-gating for Admin-only UI.
- Component breakdown per screen (e.g. Kanban board → BoardColumn → TaskCard, with props tied to
  the actual Task fields).
- State/data-fetching approach (e.g. React Query/SWR vs plain fetch — pick one and justify briefly).
- Explicit call-outs anywhere a Stitch screen's real (non-hallucinated) design implies a feature
  needing a backend change (e.g. if `documentation/API.md` truly lacks a `search` query param but
  a clean screen legitimately needs one) — flag it as a backend follow-up, don't silently design
  around a gap.

Output both deliverables as markdown. Do not write any frontend code yet — this session ends at the
plan, implementation is a separate follow-up.
```
