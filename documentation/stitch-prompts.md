# Google Stitch — Prompt Sequence for Task Board UI

Source of truth for style tokens: [`design-system/task-board/MASTER.md`](../design-system/task-board/MASTER.md).
Source of truth for screens/data shapes: [`documentation/API.md`](./API.md).

**Override note:** MASTER.md's "Page Pattern" section (`Real-Time / Operations Landing`) is a
marketing-landing-page pattern — irrelevant here, this is an authenticated internal app. Ignore it.
Use instead: **Drill-Down Analytics** dashboard style, confirmed via the `product` domain search
(match: "Productivity Tool" — Flat Design + Micro-interactions, clear hierarchy + functional colors).

## How to use this file
Paste prompts into Stitch **one at a time, in order**. Wait for each result, save a screenshot,
then move to the next. Never combine two numbered prompts into one paste — that's the #1 way
Stitch discards a working layout (see `documentation/API.md`-adjacent research notes / Stitch
prompt guide). If a result disappoints, rephrase that same numbered prompt — don't stack a fix
on top in a new prompt.

---

## 0. Foundation prompt (paste once, first)

```
Design a productivity web app called "Task Board" for teams to manage projects and tasks together.
Style: flat design, minimalist, no gradients or heavy shadows, clean lines, icon-heavy using a
consistent outline icon set (no emojis as icons). Friendly and professional SaaS mood.

Color palette:
- Primary: #0D9488 (teal)
- Accent/CTA: #EA580C (orange)
- Background: #F0FDFA (very light teal)
- Foreground text: #134E4A (dark teal)
- Border: #99F6E4
- Destructive: #DC2626

Typography: Plus Jakarta Sans for headings and body text.
Buttons: 8px border radius, 12px/24px padding. Cards: 12px border radius, subtle shadow on hover only.

Start with just the Login screen: email field, password field, a teal "Log In" button, a
"Forgot password?" link below the button, and a "Don't have an account? Register" link at the
bottom. Left-aligned card centered on a light teal background, no illustration.
```

---

## 1. Auth screens (build in this order, one prompt each)

### 1.1 Register screen
```
Create a Register screen matching the Login screen's style. Fields: Name, Email, Password.
A teal "Create Account" button. Below it, "Already have an account? Log In" link.
No role selector — registration always creates a standard member account.
```

### 1.2 "Check your email" screen (post-register)
```
Add a confirmation screen shown right after registering: a mail icon, heading "Check your email",
body text "We sent a verification link to {email}. Click it to activate your account.", and a
secondary "Resend verification email" text button below.
```

### 1.3 Login — verification-required state
```
On the Login screen, add an inline error banner state (not a popup) that shows when login fails
because the email isn't verified yet: orange-tinted banner, text "Your email isn't verified yet.",
with a small "Resend verification email" link inside the banner. This is a distinct state from the
plain "wrong email or password" red error text under the form fields.
```

### 1.4 Forgot password — step 1 (request)
```
Create a "Forgot Password" screen: heading "Reset your password", one Email field, a teal
"Send reset code" button, and a "Back to Login" link. Same card layout as Login.
```

### 1.5 Forgot password — step 2 (OTP)
```
Create the next step after submitting forgot-password: heading "Enter the code",
subtext "We sent a 6-digit code to {email}", a 6-box OTP input (one digit per box, auto-advance),
a teal "Verify code" button, and a "Didn't get a code? Resend" link.
```

### 1.6 Forgot password — step 3 (new password)
```
Create the final reset step: heading "Set a new password", one "New password" field, one
"Confirm password" field, a teal "Reset password" button. On success this should redirect to Login.
```

---

## 2. App shell (build once, reused by every screen after)

> **This is the most important prompt in the whole sequence — every later screen inherits whatever
> shell Stitch builds here. If the shell has invented nav items or header widgets, they will bleed
> into every screen after it. Get this one exactly right before moving on, and if a later screen
> shows a fabricated nav item or icon, come back and re-paste this prompt rather than patching the
> downstream screen.**

```
Design the main app shell used after login. This app has exactly four screens reachable from
navigation: Projects, My Tasks, a Project detail view (opened from a project card, not a direct
nav item), and Users (Admin only). There is no dashboard/overview page, no team-wide task list
separate from "My Tasks", no timeline/gantt view, and no settings page — do not add nav items or
icons for any of those.

Left sidebar (240px, background white, border-right 1px #99F6E4): app logo/name at top, then nav
items "Projects" and "My Tasks" only, each with an outline icon, subtle teal background when
active. At the bottom of the sidebar: the current user's name, email, and role badge (small pill,
teal for Admin, gray for Member), with a "Log Out" icon button.

Show an additional "Users" nav item ONLY when viewing this as an Admin — add a design note, since
regular members never see it.

Main content area: white background, 32px padding, a top bar showing only a page title on the left
and one primary teal action button on the right (the button varies per page — e.g. "+ New Project"
— and is added when each page is designed, not here).

Do NOT add: a notifications bell, a "Shared with Me" tab, an "Invite Team" button, a global search
bar, or an apps/grid icon menu — none of these exist in this app. The top bar for this shell prompt
should be nearly empty aside from the title placeholder and the one action button slot.
```

---

## 3. Projects screens

### 3.1 Projects list (grid)
```
Inside the app shell's main content area, build the Projects page. Title "Projects" in the top bar.
Top-right button "+ New Project" (visible for Admin only — add a design note; Members don't see this
button). Below: a responsive grid of project cards, 3 columns on desktop. Each card shows: project
name (bold), a truncated 2-line description, and a row of small overlapping circular avatars
representing members (show up to 4, then a "+N" circle if more). Cards have a hover lift shadow and
the whole card is clickable.

Also design the empty state for this page: centered icon, text "No projects yet", and for Admins a
"Create your first project" button.
```

### 3.2 New/Edit Project modal
```
Add a modal (using the modal style from the design system: white, 16px radius, centered, dark
overlay) titled "New Project" with fields: Project Name (text input) and Description (textarea,
optional). Footer has a "Cancel" text button and a teal "Create Project" button. This same modal
is reused for editing, just with the title "Edit Project" and the button reading "Save Changes".
```

### 3.3 Project detail — header + members
> **Revised after a first attempt hallucinated sprints, deadlines, an activity feed, and an
> email-invite flow — none of which exist in this app. This version has explicit negative
> constraints. If Stitch still adds extra sections, discard and re-paste this exact prompt again
> rather than trying to patch the bad result.**
```
Discard any previous result for this screen. Redesign the Project detail header strictly using
only this data: a project has a name, an optional description, and a list of members (each member
has a name, email, and avatar) — nothing else. Do NOT invent sprints, resources, deadlines, project
status, activity feeds, file uploads, comments, or notifications — none of that exists in this app.

Top bar: project name as the page title, with an edit-pencil icon next to it (visible for Admin
only), and a red trash icon button on the far right to delete the project (Admin only).
Below the title: a horizontal row of member avatars (show name on hover), and a small
"+ Add Member" pill button at the end of the row — this opens a dropdown to add an EXISTING user
to the project, not an email invite. That's the entire screen — no task list here, the task board
is a separate screen requested next.
```

### 3.4 Add Member modal
```
Add a modal titled "Add Member" with a searchable dropdown/select listing users not already in the
project (name + email shown per option, pulled from the existing user list — this is NOT an email
invite, there is no "invite by email" feature). A teal "Add" button. Show a small state for
"No users available to add" when everyone is already a member.
```

---

## 4. Tasks — the kanban board

A task has exactly these fields, nothing more: title, description (optional), status
(`To Do` / `In Progress` / `Done` — exactly these three, no extra columns like "Backlog" or
"Review"), priority (`Low` / `Medium` / `High` — no other tiers), due date (optional), a creator,
and an optional assignee. **There are no labels, categories, tags, subtasks, checklists, comments,
or file attachments anywhere in the task model — do not add any of them.**

### 4.1 Board layout
```
This board is part of the existing Project detail screen — it goes directly below the project
name header and the member avatars row already designed, on the same page. It is not a new
top-level screen and does not get its own nav item or top bar; keep the app shell's sidebar, and
keep the project title + member avatars visible above the board exactly as already designed.

Add a Kanban board with exactly three columns: "To Do", "In Progress", "Done" — no other columns.
Each column header shows only the column name and a count badge (small gray pill with the number
of tasks) — no "..." menu or other column-level controls, since these three statuses are fixed and
not user-configurable. Columns have light gray background (#F8FAFC), full height, horizontally
scrollable as a group on smaller screens.

Each column has a "+ Add Task" ghost button at the bottom. Do not add a backlog column, swimlanes,
a global search bar, or any grouping beyond these three statuses.
```

### 4.2 Task card
```
Design the task card used inside kanban columns: white background, 8px radius, small shadow.
Shows only: task title (bold, 1 line truncated), a priority badge (small colored pill — red for
High, orange for Medium, gray for Low — these are the only three priority values), a due-date row
with a calendar icon (shown in red text if overdue), and a small circular avatar in the
bottom-right for the assignee (show a dashed empty circle with a "+" if unassigned). Do not add
category tags, labels, or a progress/checklist indicator — the task model has no such fields.
```

### 4.3 Filters bar
```
Above the kanban board, add a filters row: a Priority dropdown (All/Low/Medium/High), an Assignee
dropdown (All + list of project members with avatars), and a search input on the right with a
magnifying-glass icon for filtering by task title. Add a small "Clear filters" text link that only
appears when a filter is active. Do not add a category/label filter — that field doesn't exist.
```

### 4.4 Task detail / edit panel
```
Design a right-side slide-in panel (not a centered modal) that opens when a task card is clicked.
Shows exactly: Title (editable inline), Description (editable textarea), a Status dropdown, a
Priority dropdown, a Due Date picker, an Assignee dropdown (only current project members
selectable), and read-only "Created by {name} on {date}" text at the bottom. Include a
"Delete Task" text link in red at the very bottom, visible only to the task's creator or an Admin —
add a design note for that condition. Do not add a comments section, activity log, or file
attachments — none of that exists for tasks in this app.
```

### 4.5 New Task modal
```
Add a "New Task" modal (opened from the "+ Add Task" button in a column) with exactly these fields:
Title (required), Description (optional), Priority dropdown (default Medium), Due Date picker
(optional), Assignee dropdown (optional, current project members only — no one outside the project
can be selected). Footer: "Cancel" and teal "Create Task" button. No other fields.
```

---

## 5. My Tasks page
```
Design the "My Tasks" page (from the sidebar nav item) — tasks assigned to the current user across
all their projects. Same top bar pattern, title "My Tasks", no create button here. Below: the same
filters row as the kanban board (Priority, Assignee is implicitly "me" so omit it, search by title)
plus a Project dropdown to narrow by project, and a Status dropdown instead of columns — tasks
render as a simple stacked list of task cards (same card style as the kanban ones, same fields
only) instead of columns, since tasks span multiple projects. Include the same empty state pattern:
icon + "No tasks assigned to you".
```

---

## 6. Admin — Users page

A user has exactly: name, email, role (`Admin` or `Member` — only these two, no other tiers), and
a verified/unverified state. There is no "last active", "department", or "team" field — do not add
columns for any of that.

```
Design the "Users" page (Admin-only, from sidebar). Title "Users", top-right "+ New User" button.
Below: a table with columns Name, Email, Role (badge, same style as sidebar), Verified (green check
or gray dash icon), Joined date, and a row-end kebab menu (Edit / Delete) — no other columns.
Include pagination controls at the bottom (Previous / page numbers / Next), matching the
`page`/`limit`/`totalPages` pattern from the API.
```

### 6.1 New/Edit User modal
```
Add a modal titled "New User" with exactly these fields: Name, Email, Password, and a Role dropdown
with only two options (Admin / Member). For "Edit User", drop the Password field and keep
Name/Email/Role, with a note that Admins can change any user's role here. No other fields.
```

---

## 7. Shared states (do these last, as small targeted edits)

Loading:
```
For the Projects grid, the kanban board, and the Users table: design a loading skeleton state —
gray pulsing rectangles matching each component's real shape (card outlines, column outlines,
table rows). Don't use a spinner for these three; use skeletons.
```

Error:
```
Design a generic inline error state component: a light red background banner with a warning icon,
an error message, and a "Try again" text button — used when a list fails to load.
```

404 / no access:
```
Design a full-page "Not Found" state for when a project or task doesn't exist or isn't accessible:
centered icon, heading "Not found", subtext "This may have been deleted or you don't have access
to it.", and a button back to Projects.
```

---

## Notes carried over from ERD / API for whoever builds this
- Role is binary and global (`ADMIN` / `MEMBER`) — there is no per-project role. Admin-only actions:
  create/edit/delete project, add/remove members, manage users. (`documentation/API.md` §4, §6)
- A task's **status** can be changed by creator, assignee, or Admin. Full task **edit** (title,
  description, priority, due date, assignee) is creator/Admin only — the assignee cannot edit those
  fields, only status. The task panel design (4.4) must reflect this with two different affordances,
  not one generic "Edit" permission.
- `assigneeId` must always be restricted to current project members in any dropdown — the backend
  rejects (`400`) an assignee who isn't a project member.
