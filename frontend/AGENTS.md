<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

---

# Task Board — Frontend Agent Rules

## Project Overview

This is a **team task management app** built for a technical assessment: authenticated users create projects, add members to them, and manage tasks on a per-project Kanban board.

- **Stack**: Next.js 16.2.12, React 19.2.4, TypeScript, Tailwind CSS 4
- **App Router** (not Pages Router) — all routes live under `app/`
- **Design system**: "Teal Precision" — flat, minimalist SaaS aesthetic, teal primary + orange CTA accent, Plus Jakarta Sans font, no gradients/heavy shadows, 8px/12px/4px rounding scale
- **Backend API**: Express + TypeScript + PostgreSQL + Prisma, **custom token auth** — NOT cookie session, NOT standard `Bearer` — see `../documentation/API.md` §1. Two roles: `ADMIN`, `MEMBER`.
- **Full auth flow is real and required**: register → email verification (link-based) → login, plus a 3-step OTP forgot-password flow. This is not an internal no-auth tool.

---

## 1. Before Writing ANY Code

### Read the backend API contract first — it is the only source of truth
Read `../documentation/API.md` in full before building any screen or API call. It contains every endpoint, exact request/response shapes, role rules, and status codes. The data model is exactly **4 entities** — `User` (name, email, role: ADMIN|MEMBER, isVerified), `Project` (name, description — **no status, no owner, no billing/plan field**), `ProjectMember` (join table — the *only* way a user relates to a project, no per-project role), `Task` (title, description, status: TODO|IN_PROGRESS|DONE, priority: LOW|MEDIUM|HIGH, dueDate, creatorId, assigneeId). If a screen shows a field, page, or button that doesn't map to something in API.md, it does not exist in the backend — do not build UI for it.

**Critical auth facts (API.md §1):**
- Header format is `Authorization: <ROLE> <accessToken>` where `<ROLE>` is literally `ADMIN` or `MEMBER` — never `Bearer`. Every login/verify/refresh response includes a `scheme` field; always use that value as the header prefix, don't hardcode the role client-side.
- Store `{ accessToken, refreshToken, scheme }` together (e.g. one localStorage entry). Access tokens are short-lived (~15m); refresh tokens rotate on every use.
- On any `401` from a protected call, attempt exactly one `POST /auth/refresh`; if that also fails, clear storage and redirect to `/login`.
- Response envelope is always `{ success, message, data, errors? }` (errors present only on `400` validation failures, Zod tree format). List endpoints add a `meta: { page, limit, total, totalPages }` alongside `data`.

### Read the stitch designs — but DO NOT trust them uncritically
Screens live under `../stitch_task_board_productivity_app/<screen_folder>/` (each folder should contain `screen.png` + `code.html`; the shared design tokens live in `teal_precision/DESIGN.md`). These were AI-generated iteratively and **many screens hallucinated features that don't exist in the backend** — fake nav items, fake stats, fake billing/plan concepts, a sharing feature that isn't real, etc. Before implementing any screen, cross-check every visible element against `API.md`. If you can't find a corresponding endpoint or field, strip it — never implement a hallucinated feature just because it's in the screenshot.

`documentation/stitch-prompts.md` (in the repo root's `documentation/` folder) has the *intended* design brief per screen, including the negative constraints we already learned we needed ("no Dashboard/Team Tasks/Timeline/Settings nav", "no Shared with Me", "no billing", etc.) — read it for the *intent*, but verify the actual current screen against it yourself; some corrective edits failed to apply and the file may not reflect the current state of every screen.

### Screen trust table — use this before opening each folder

| Folder | Status | What to do |
|---|---|---|
| `login_task_board` | ✅ Clean | Implement as-is |
| `register_task_board` | ✅ Clean | Implement as-is (client-side "Confirm Password" is fine, backend only needs one `password`) |
| `login_unverified_email_state_task_board` | ✅ Clean | Implement as-is — this is a distinct banner state, not the same as wrong-password error |
| `verify_email_task_board` | ✅ Clean | Implement as-is; drop the "contact support" link, no such feature |
| `forgot_password_task_board` | ✅ Clean | Implement as-is |
| `otp_verification_task_board` | ✅ Clean | Implement as-is |
| `reset_password_task_board` | ✅ Clean | Implement as-is; drop the fake "© 2024 TaskStream Enterprise. All security protocols active." footer and the "different from previous passwords" claim — no password-history check exists |
| `project_detail_with_task_board_taskboard` | ✅ Clean — **reference standard** | Best example of the correct app shell + project header + Kanban together |
| `project_detail_with_filters_taskboard` | ✅ Clean-ish | Best example of the filters row (Priority/Assignee/search). Strip the leftover "Enterprise Plan" text under the logo |
| `project_detail_refined_task_cards` | ✅ Clean-ish | Good task card reference. Strip "Enterprise Plan" text |
| `task_board_finalized_model_taskboard` | ✅ Clean-ish | Strip "Enterprise Plan" text |
| `main_app_shell_projects_admin` | ⚠️ Minor | Sidebar has an extra "Settings" item — remove it, no settings page exists |
| `projects_dashboard_taskboard` | ⚠️ Minor | Same — remove "Settings" from sidebar |
| `projects_load_error_state` | ⚠️ Minor | Rename app title to "TaskBoard" (shows "TaskStream"); the "Search projects..." bar has no backing `search` query param in API.md — either omit it or flag as a backend follow-up, don't wire it to nothing |
| `users_management_taskboard_1`, `users_management_taskboard_2` | ⚠️ Check both | Two variants exist — open both, use whichever has app name "TaskBoard" (not "TaskStream"); add "Users" to the sidebar (active state) regardless, it's missing on both |
| `edit_project_modal_taskboard` | ⚠️ Minor | The modal content itself (Name, Description fields) is correct — ignore the broken shell visible behind it. **Strip the "Project ID: PRJ-4923" line** — projects don't expose a human-readable ID, only a UUID never shown in UI |
| `add_member_modal_taskboard` | ⚠️ Minor | Modal content is correct, ignore the broken shell behind it |
| `new_project_modal_taskboard` | ⚠️ Minor | Modal content is correct, ignore the broken shell behind it |
| `team_management_taskboard` | ❌ Do not use | Full hallucinated shell (Dashboard/Team Tasks/Timeline/Settings, fake member-growth/admin-count/verified% stats, fake job titles, billing text). Use the `users_management_taskboard_*` folders instead for this page |
| `projects_loading_skeleton` | ❌ Rebuild shell | Skeleton shapes are fine, rebuild the surrounding shell clean (see `main_app_shell_projects_admin` for the correct nav) |
| `users_loading_skeleton` | ❌ Rebuild shell | Same |
| `task_board_loading_skeleton` | ❌ Rebuild shell | Same |
| `my_tasks_taskboard` | ❌ Rebuild | Broken shell, **and** tasks are shown with a binary checkbox — wrong, status has 3 values (TODO/IN_PROGRESS/DONE), a checkbox can't represent "In Progress". Build a status badge/dropdown per task instead, per `documentation/stitch-prompts.md` §5 |
| `not_found_taskboard` | ❌ Rebuild shell | Keep the core message (icon + "Not found" + description + "Back to Projects" button); drop the fabricated footer links (System Status/Contact Support/Security Policy) and the fake "PROJECT LEAD" job title badge |
| `project_details_header_only_taskboard` | ❌ Rebuild shell | Drop the fabricated approval-note blockquote and the "PROJECT INITIALIZED" badge — a project only has name, description, members |
| `new_task_modal_taskboard` | ❌ Do not use as reference | This screen actually shows an *edit/status* form (has a Status field + "Update Status" button), not task creation. Build the New Task modal fresh from `POST /tasks` in API.md: Title (required), Description, Priority (default Medium), Due Date, Assignee — **no Status field**, new tasks always start at `TODO` |
| `teal_precision` | 📐 Design tokens | Not a screen — read `DESIGN.md` here for the authoritative color/type/spacing tokens |

If a folder referenced above doesn't exist or is empty when you check, the design asset hasn't been exported yet — flag it rather than guessing at the layout.

---

## 2. Directory Structure

```
app/
  layout.tsx                # Root layout — Plus Jakarta Sans font
  globals.css                # Design tokens, utility classes
  page.tsx                   # Root redirect (token check → /projects or /login)
  (auth)/                    # Route group — shared centered-card auth layout
    layout.tsx
    login/
      page.tsx
      LoginForm.tsx           # 'use client'
    register/
      page.tsx
      RegisterForm.tsx        # 'use client'
    verify-email/
      page.tsx                # reads ?token= from URL, calls verify, 'use client' (needs useSearchParams)
    forgot-password/
      page.tsx
      ForgotPasswordFlow.tsx  # 'use client' — owns the 3-step state machine (request → otp → reset)
  (app)/                     # Route group — sidebar + topbar shell
    layout.tsx                # Renders Sidebar + Topbar, reads current user for role-gating
    projects/
      page.tsx                 # Projects list (server component, fetches list)
      [id]/
        page.tsx                 # Project detail: header + members + Kanban board
        ProjectBoard.tsx         # 'use client' — filters + columns + task cards
        TaskDetailPanel.tsx      # 'use client' — slide-in edit panel
    my-tasks/
      page.tsx
      MyTasksList.tsx          # 'use client' — filters
    users/
      page.tsx                  # Admin-only — server-side role guard, redirect non-admins
      UsersTable.tsx            # 'use client' — pagination, edit/delete actions

components/
  ui/
    Sidebar.tsx                # Projects, My Tasks, Users (Admin only)
    Topbar.tsx
    Card.tsx
    TextInput.tsx
    PasswordInput.tsx          # 'use client'
    OtpInput.tsx                # 'use client' — 6-box auto-advance
    Button.tsx
    Modal.tsx
    Avatar.tsx
    AvatarGroup.tsx             # overlapping avatars + "+N"
    RoleBadge.tsx                # ADMIN/MEMBER pill
    StatusBadge.tsx              # TODO/IN_PROGRESS/DONE pill
    PriorityBadge.tsx            # LOW/MEDIUM/HIGH pill
    DataTable.tsx                 # Users table
    Pagination.tsx
    EmptyState.tsx
    ErrorBanner.tsx               # + "Try again"
    LoadingSkeleton.tsx

lib/
  api/
    client.ts                  # Shared fetch wrapper — Authorization: <scheme> <token>, 401 → one refresh attempt → logout
    auth.ts                     # register / login / verify-email / resend / refresh / logout / me / forgot-password flow
    users.ts                     # list / create / update / delete (Admin)
    projects.ts                   # list / get / create / update / delete / addMember / removeMember
    tasks.ts                       # list / getMy / get / create / update / updateStatus / delete
  validations.ts                 # form validation helpers

types/
  api.ts                        # Mirrors backend shapes exactly — copy from API.md, do not hand-invent
```

### Rules

- **Route groups**: `(auth)` for the auth screens, `(app)` for the sidebar/topbar shell
- **Page files**: Always `page.tsx` (server component) + a `PascalCase.tsx` client component for anything interactive
- **New pages** go under the appropriate route group, not at root `app/` level
- **Shared components** go in `components/ui/`
- **API functions** go in `lib/api/` — one file per domain (`auth.ts`, `projects.ts`, `tasks.ts`, `users.ts`)
- **Types** go in `types/api.ts` — kept in lockstep with `API.md`, not reinvented per-feature

---

## 3. `'use client'` Rules — CRITICAL

**Default is server component.** Only add `'use client'` when the file uses React hooks, browser APIs, or `useSearchParams`/`useRouter`.

### Files that NEED `'use client'`
- All auth forms: `LoginForm`, `RegisterForm`, `ForgotPasswordFlow`
- `verify-email/page.tsx` (needs `useSearchParams` to read `?token=`)
- `ProjectBoard.tsx`, `TaskDetailPanel.tsx`, `MyTasksList.tsx`, `UsersTable.tsx` — all own filter/edit state
- `Modal.tsx`, `PasswordInput.tsx`, `OtpInput.tsx` — internal interactive state

### Files that must NEVER have `'use client'`
- `page.tsx` files — always server components (except `verify-email/page.tsx`, noted above)
- `layout.tsx` files — always server components
- Purely presentational components: `Card`, `TextInput`, `Button`, `Avatar`, `AvatarGroup`, `RoleBadge`, `StatusBadge`, `PriorityBadge`, `EmptyState`, `Sidebar`, `Topbar`
- Files in `lib/`, `types/`

---

## 4. Shared Components — Reuse, Don't Duplicate

Before creating ANY UI element, check `components/ui/` for an existing component.

| Component | Props | Notes |
|---|---|---|
| `Sidebar` | `role` | Renders Projects + My Tasks always; Users only if `role === 'ADMIN'`. No Dashboard/Team Tasks/Timeline/Settings — those don't exist |
| `Topbar` | `title`, `actionSlot?` | Page title left, one primary action button right (varies per page) — no search bar, no notification bell, no "Invite Team" |
| `Card` | `children`, `className` | White surface, `1px` border in the token border color, 12px radius |
| `TextInput` / `PasswordInput` | `label`, `name`, `value`, `onChange`, `error`, `required` | — |
| `OtpInput` | `length`, `value`, `onChange` | 6-box auto-advance for the reset-password OTP step |
| `Button` | `variant` (primary/secondary/destructive), `loading`, `disabled` | Primary = teal, CTA/destructive = orange/red per token |
| `Modal` | `title`, `onClose`, `children`, `footer` | Reused for New/Edit Project, Add Member, New Task |
| `Avatar` / `AvatarGroup` | `user` / `users`, `max` | `AvatarGroup` shows up to 4 + "+N" |
| `RoleBadge` | `role: 'ADMIN' \| 'MEMBER'` | — |
| `StatusBadge` | `status: 'TODO' \| 'IN_PROGRESS' \| 'DONE'` | Never render task status as a checkbox — 3 states, not 2 |
| `PriorityBadge` | `priority: 'LOW' \| 'MEDIUM' \| 'HIGH'` | Red/orange/gray per DESIGN.md |
| `DataTable` | `columns`, `rows` | Users table: Name, Email, Role, Verified, Joined, Actions — no job-title column, no growth stats |
| `Pagination` | `page`, `totalPages`, `onChange` | Drives `page`/`limit` query params |
| `EmptyState` | `icon`, `title`, `description`, `action?` | "No projects yet", "No tasks assigned to you", etc. |
| `ErrorBanner` | `message`, `onRetry` | No fabricated error codes — show the real `message` from the API error envelope |
| `LoadingSkeleton` | `variant` (card/row/column) | Never render alongside an `ErrorBanner` for the same list — loading and error are mutually exclusive states |

### Rules
- **Never duplicate** input, button, table, modal, or badge markup in page components — use the shared component
- **If a pattern repeats 2+ times**, extract it to `components/ui/`
- **Props over variants**: add a prop to an existing component rather than creating a near-identical copy

---

## 5. Tailwind CSS v4 — CRITICAL GOTCHAS

### Known bug: Spacing token collision
Once `globals.css`'s `@theme inline` block defines custom spacing tokens (`--spacing-xs` … `--spacing-3xl`, matching `teal_precision/DESIGN.md`'s spacing scale), Tailwind v4 shares the spacing namespace with ALL size-derived utilities:

```
--spacing-lg: 24px  →  max-w-lg = 24px  (WRONG, should be 32rem)
--spacing-xl: 32px  →  max-w-xl = 32px  (WRONG, should be 36rem)
```

**Rule**: NEVER use `max-w-sm`, `max-w-md`, `max-w-lg`, `max-w-xl`, `max-w-2xl`, `max-w-3xl` (Tailwind defaults) once those tokens exist — use explicit pixel values instead:

```
max-w-[384px]   instead of   max-w-sm
max-w-[448px]   instead of   max-w-md
max-w-[512px]   instead of   max-w-lg
max-w-[576px]   instead of   max-w-xl
```

Same applies to `w-lg`, `w-xl`, `min-w-lg`, `min-h-lg`, `size-lg`, etc. Padding, margin, and gap with custom names (`p-lg`, `gap-md`) are fine — they resolve to the custom spacing values.

### Design tokens (from `teal_precision/DESIGN.md`)

**Colors:**
```
Primary:      #0D9488   — key actions, active nav state, primary buttons
Accent/CTA:   #EA580C   — create/submit CTAs, destructive-adjacent emphasis
Background:   #F0FDFA
Foreground:   #134E4A   — body text/headings
Border:       #99F6E4
Destructive:  #DC2626
```

**Typography:** Plus Jakarta Sans throughout (headings and body).

**Rounding:** `4px` small elements (chips/badges), `8px` standard (buttons/inputs), `12px` containers (cards/modals).

**Elevation:** No gradients or heavy shadows. Cards: white bg, `1px` border in the border token, subtle lift shadow on hover only (`0 4px 12px rgba(13,148,136,0.08)`).

---

## 6. Responsive Design — REQUIRED

The original spec requires "a responsive layout suitable for desktop and mobile" — this is not an internal desktop-only tool. Every screen must work down to a phone width.

### Rules
- **Sidebar**: fixed width only at `lg:` and above (≥1024px). Below that, collapse to an off-canvas drawer toggled from `Topbar` — never force horizontal scroll on the whole page.
- **Kanban board (`ProjectBoard`)**: 3 columns side-by-side at `lg:`; below that, either horizontal-scroll the column group with clear snap points, or stack columns vertically — pick one and apply it consistently, don't mix.
- **`DataTable`** (Users): wrap in its own `overflow-x-auto` so only the table scrolls, never the whole page; consider a stacked-card fallback below `md`.
- **Forms**: single column below `md`, no fixed-width flex rows.
- **Test at minimum**: `375px`, `768px`, `1024px`, `1440px` — no horizontal page scroll, no overlapping/cut-off content at any of them.

---

## 7. Stitch Design Integration Workflow

When implementing a screen:

1. **Check the screen trust table above first** — know before you open the folder whether it's clean, needs minor stripping, or shouldn't be used as a structural reference at all.
2. **Read** `screen.png` for the visual layout.
3. **Read** `code.html` for exact classes/structure — but validate every data-bearing element against `API.md` as you go; don't transcribe blindly.
4. **Identify shared components** — which parts map to existing `components/ui/` components?
5. **Translate** HTML to React/Next.js: static → server component, interactive → client component, `onclick` → `onClick`, `<a href="#">` → `<Link>`, `class` → `className`.
6. **Test** in browser against `screen.png` — but where the screenshot shows a hallucinated element (per the trust table), match the *layout quality*, not that specific content.

---

## 8. API Integration Rules

### Fetch wrapper (`lib/api/client.ts`)
- ALL API calls go through one shared wrapper
- Every authenticated call sets `Authorization: <scheme> <accessToken>` — read `scheme` from stored auth state, never hardcode `MEMBER` or `ADMIN`
- On `401`, attempt exactly one `POST /auth/refresh`; if that fails too, clear stored auth and redirect to `/login`
- Parse the `{ success, message, data, errors? }` envelope once in the wrapper; surface `errors` (Zod tree) for form field-level messages, `message` for everything else
- Never introduce Axios or a second HTTP client — `fetch` + this wrapper is the only path

### Adding new API functions
```typescript
// lib/api/projects.ts
import { apiFetch } from './client';
import { Project, PaginatedResponse } from '@/types/api';

export async function listProjects(page = 1, limit = 20): Promise<PaginatedResponse<Project>> {
  return apiFetch(`/projects?page=${page}&limit=${limit}`);
}
```

### Role-gating
Client-side role checks (hiding the "Users" nav item, hiding "+ New Project" for members) are UX-only — always let the backend `403` be the real enforcement. Never assume a hidden button means the action is actually blocked; the corresponding API call must still handle a `403`/`404` response gracefully.

---

## 9. File Naming Conventions

- **Pages**: `page.tsx`
- **Client interactive components**: `PascalCase.tsx` (e.g. `LoginForm.tsx`, `ProjectBoard.tsx`)
- **Shared components**: `PascalCase.tsx` in `components/ui/`
- **API service files**: `camelCase.ts` in `lib/api/`
- **Type files**: `camelCase.ts` in `types/`

---

## 10. Verification Checklist

Before marking any task as complete:

- [ ] `npx tsc --noEmit` passes with zero errors
- [ ] `npm run dev` starts without errors
- [ ] Visual output matches the stitch screenshot **minus** anything flagged in the screen trust table
- [ ] No hallucinated element made it into the implementation — spot-check against `documentation/API.md` one more time (no Dashboard/Team Tasks/Timeline/Settings nav, no billing/plan text, no Shared with Me, no invite-by-email, no fake stats, no job titles, no checkbox-only task status, no fabricated project/user IDs)
- [ ] All shared components are reused (no duplicated input/button/card/table/badge markup)
- [ ] `'use client'` is ONLY on components that need hooks/browser APIs
- [ ] No `max-w-lg`, `max-w-xl`, etc. once spacing tokens exist — use `max-w-[Xpx]` instead
- [ ] API calls use the shared `fetch` wrapper with `Authorization: <scheme> <token>` — never a bearer-only header, never a cookie assumption
- [ ] Request/response shapes match `API.md` field-for-field
- [ ] Links use Next.js `<Link>`, not `<a>`
- [ ] Forms handle loading, field-level validation errors (from `errors`), and general API errors (from `message`)
- [ ] A list's loading skeleton and its error banner are never both visible at once
- [ ] Screen checked at `375px`, `768px`, `1024px`, `1440px` — no horizontal scroll, sidebar collapses on mobile

---

## 11. Design System Quick Reference

- **Primary**: `#0D9488` (teal)
- **Accent/CTA**: `#EA580C` (orange)
- **Background**: `#F0FDFA`
- **Foreground**: `#134E4A`
- **Border**: `#99F6E4`
- **Destructive**: `#DC2626`
- **Font**: Plus Jakarta Sans
- **Rounding**: `4px` chips/badges, `8px` buttons/inputs, `12px` cards/modals
- **Elevation**: flat — white cards, `1px` border, soft hover-only shadow, no gradients/glass
- **Spacing baseline**: 4px increments (`xs:4 sm:8 md:16 lg:24 xl:32 2xl:48 3xl:64`)
