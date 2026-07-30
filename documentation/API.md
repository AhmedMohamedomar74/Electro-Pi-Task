# Task Board API — Frontend Integration Reference

Base URL (local dev): `http://localhost:3000/api/v1`
Interactive Swagger UI: `http://localhost:3000/api/docs`

This document covers the **Auth**, **Users**, **Projects**, and **Tasks** modules.

---

## 1. Authentication scheme (read this first — it's not standard Bearer)

Every protected endpoint expects an `Authorization` header shaped like:

```
Authorization: <ROLE> <accessToken>
```

Where `<ROLE>` is **literally** `ADMIN` or `MEMBER` — not the word `Bearer`. The role in the header must match the role of the user the token belongs to (it's how the backend picks which signing secret to verify against). Every login/verify/refresh response tells you which scheme to use via the `scheme` field — always send that value back as the header prefix.

Example:
```
Authorization: MEMBER eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

**Practical implication for the frontend:** store `scheme` alongside `accessToken`/`refreshToken` (e.g. in the same auth store/localStorage entry), and build the header as `` `${scheme} ${accessToken}` `` on every authenticated request.

### Token lifetimes
- **Access token**: short-lived (`~15m`). Send it on every protected request.
- **Refresh token**: long-lived (`~7d`), opaque (not a JWT). Use `POST /auth/refresh` to exchange it for a new pair before/when the access token expires. **Refresh tokens rotate on every use** — the old refresh token stops working the moment a new one is issued, so always store whatever refresh token came back most recently.

---

## 2. Response envelope

All responses share one shape.

**Success:**
```json
{ "success": true, "message": "Human-readable message", "data": { /* endpoint-specific, can be null */ } }
```

**Error:**
```json
{ "success": false, "message": "Human-readable error message" }
```
Validation errors (400, from malformed request bodies) additionally include an `errors` field with field-level detail (Zod's tree format):
```json
{ "success": false, "message": "Validation error", "errors": { "properties": { "email": { "errors": ["Invalid email"] } } } }
```

### HTTP status codes used
| Code | Meaning |
|---|---|
| 200 | Success |
| 201 | Resource created |
| 400 | Validation error, or invalid/expired OTP/token |
| 401 | Missing/invalid/expired auth token, or wrong login credentials |
| 403 | Authenticated but not allowed (e.g. email not verified, or wrong role) |
| 404 | Resource not found |
| 409 | Conflict (email already in use) |

---

## 3. Auth endpoints (`/auth/*`, all public unless noted)

### `POST /auth/register`
Self-registration. **Always creates a `MEMBER`** — there is no way to pass a role here.

Request:
```json
{ "name": "John Doe", "email": "john@example.com", "password": "secret123" }
```
Response `201`:
```json
{ "success": true, "message": "Registration successful. Check your email for verification link.",
  "data": { "id": "uuid", "email": "john@example.com", "name": "John Doe" } }
```
`409` if email already registered. **No tokens are returned** — the account is unverified and cannot log in yet.

### Email verification is link-based (not OTP)
After register (or admin-create, see below), an email is sent containing a link:
```
${FRONTEND_URL}/verify-email?token=<64-char-hex-token>&email=<email>
```
**The frontend must have a route at `/verify-email`** that reads the `token` query param and calls the endpoint below. The `email` param is included for display purposes only (e.g. "Verifying you@example.com...") — the API call itself only needs `token`.

### `POST /auth/verify-email`
Request:
```json
{ "token": "a1b2c3...64 hex chars" }
```
Response `200` — **verification logs the user in immediately**, tokens are returned:
```json
{ "success": true, "message": "Email verified successfully",
  "data": { "accessToken": "...", "refreshToken": "...", "scheme": "MEMBER" } }
```
`400` if the token is invalid, already used, already verified, or expired. Tokens are single-use.

### `POST /auth/resend-verification`
Request: `{ "email": "john@example.com" }`
Response `200` always, same generic message regardless of whether the email exists or is already verified (prevents account enumeration):
```json
{ "success": true, "message": "If the email exists, a verification link has been sent", "data": null }
```
Issuing a new link invalidates any previously sent one.

### `POST /auth/login`
Request:
```json
{ "email": "john@example.com", "password": "secret123" }
```
Response `200`:
```json
{ "success": true, "message": "Login successful",
  "data": { "accessToken": "...", "refreshToken": "...", "scheme": "MEMBER" } }
```
- `401` — wrong email or password (message is intentionally generic, doesn't reveal which one).
- `403` `"Email not verified"` — account exists and password is correct, but the user hasn't clicked the verification link yet. **Frontend should route the user to a "check your email" / resend-verification screen on this specific 403.**

### `POST /auth/refresh`
Request: `{ "refreshToken": "..." }`
Response `200` — a **new** pair, old refresh token is now dead:
```json
{ "success": true, "message": "Token refreshed",
  "data": { "accessToken": "...", "refreshToken": "...", "scheme": "MEMBER" } }
```
`401` if the refresh token is invalid or expired → treat as a full logout (clear stored tokens, redirect to login).

### `POST /auth/logout` — **protected**
No body. Requires `Authorization` header. Invalidates the stored refresh token server-side.
Response `200`, `data: null`.

### `GET /auth/me` — **protected**
Response `200`:
```json
{ "success": true, "message": "Success",
  "data": { "id": "uuid", "name": "John Doe", "email": "john@example.com", "role": "MEMBER", "isVerified": true, "createdAt": "2026-..." } }
```

### `PATCH /auth/me` — **protected** (edit your own profile)
Request (both optional, at least one required):
```json
{ "name": "New Name", "email": "new@example.com" }
```
Response `200` with the updated profile (same shape as `GET /auth/me`).
- **Changing `email` flips `isVerified` back to `false`** and sends a new verification link to the new address. The user's current access token keeps working until it naturally expires, but they will not be able to log in again (or their existing session's follow-up requests requiring re-auth) until they re-verify the new email.
- `409` if the new email is already taken by someone else.
- Role **cannot** be changed here — only an Admin can change roles (see Users module).

### `POST /auth/forgot-password`
**This flow is still OTP-based** (only signup verification switched to links). 3 separate steps:

1. `POST /auth/forgot-password` — `{ "email": "john@example.com" }` → `200` always, generic message (no enumeration). If the account exists, a 6-digit OTP is emailed.
2. `POST /auth/verify-reset-otp` — `{ "email": "john@example.com", "otp": "123456" }` → `200` with a one-time **reset token**:
   ```json
   { "success": true, "message": "OTP verified", "data": { "resetToken": "..." } }
   ```
   `400` if OTP is wrong/expired. The OTP is consumed on success (single use).
3. `POST /auth/reset-password` — `{ "resetToken": "...", "newPassword": "newSecret456" }` → `200`, `data: null`. `400` if the reset token is invalid/expired. **This also revokes any existing refresh token** — the user must log in again everywhere after a password reset.

---

## 4. Users endpoints (`/users/*`, **all Admin-only**)

Every route below requires `Authorization: ADMIN <token>`. A `MEMBER` token gets `403` on all of them.

### `GET /users`

Query params: `page` (default 1) / `limit` (default 20, max 100). Response now includes a `meta` object alongside `data`:

Response `200`:
```json
{ "success": true, "message": "Success",
  "data": [ { "id": "uuid", "name": "Jane", "email": "jane@example.com", "role": "MEMBER", "isVerified": true, "createdAt": "..." }, ... ],
  "meta": { "page": 1, "limit": 20, "total": 3, "totalPages": 1 } }
```
Useful for populating an "add member to project" picker once the Projects module exists.

### `POST /users`
Admin creates a user with an **explicit role** (unlike public `/auth/register`, which is always `MEMBER`).
Request:
```json
{ "name": "Jane Doe", "email": "jane@example.com", "password": "secret123", "role": "ADMIN" }
```
Response `201` with the created user (safe fields only). `409` if email taken.
**The new user still goes through the same unverified → verification-link → login gate** — they cannot log in until they click the link emailed to them, even though an Admin created the account.

### `PATCH /users/:id`
Admin edits any user's `name`, `email`, and/or `role` (all optional, at least one required):
```json
{ "name": "Jane Updated", "role": "MEMBER" }
```
Response `200` with the updated user.
- Changing `email` triggers the same re-verification behavior as `PATCH /auth/me` (isVerified → false, new link sent).
- Changing `role`: takes effect immediately for future logins/token issuance. **Caveat:** if that user has a currently-live access token, it still carries the old role until it expires (≤15 min) — access tokens are stateless JWTs, this is a bounded, accepted window, not a bug.
- `404` if `:id` doesn't exist, `409` if the new email is taken.

### `DELETE /users/:id`
Response `200`, `data: null`. `404` if not found.

---

## 6. Projects endpoints (`/projects/*`)

### Access rules
| Role | List / View | Create | Update / Delete | Manage members |
|---|---|---|---|---|
| Admin | All projects | ✅ | ✅ | ✅ |
| Member | Only projects they belong to | ❌ 403 | ❌ 403 | ❌ 403 |

### Authorization header
Same scheme as all other endpoints — `` `${scheme} ${accessToken}` `` (see §1). A `MEMBER` token gets `403` on write endpoints, and `404` (not `403`) if they try to access a project they don't belong to — preventing information leakage.

---

### `GET /projects`
List projects. Admins see all projects; members see only their own. Supports `page` (default 1) / `limit` (default 20, max 100) query params. Response includes `meta`:

Response `200`:
```json
{ "success": true, "message": "Success",
  "data": [
    { "id": "uuid", "name": "Demo Project", "description": "A demo project",
      "createdAt": "2026-...", "updatedAt": "2026-...",
      "members": [
        { "userId": "uuid", "projectId": "uuid", "createdAt": "...",
          "user": { "id": "uuid", "name": "Admin", "email": "admin@example.com", "role": "ADMIN", "isVerified": true, "createdAt": "..." }
        }
      ]
    }
  ],
  "meta": { "page": 1, "limit": 20, "total": 5, "totalPages": 1 } }
```

---

### `GET /projects/:id`
Get a single project with its members. Non-members (including members who don't belong) get `404`.

Response `200` — same shape as a single item in the list above.
`404` if not found or not accessible.

---

### `POST /projects` — **Admin only**
Create a new project.

Request:
```json
{ "name": "Sprint 24", "description": "Tasks for the next sprint" }
```
Response `201`:
```json
{ "success": true, "message": "Project created",
  "data": { "id": "uuid", "name": "Sprint 24", "description": "Tasks for the next sprint", "createdAt": "...", "updatedAt": "...", "members": [] }
}
```
`400` if validation fails (name required, max 150 chars; description max 2000).
`403` if not admin.

---

### `PATCH /projects/:id` — **Admin only**
Update a project's name and/or description (at least one required).

Request:
```json
{ "name": "Sprint 24 — Extended" }
```
Response `200` with the updated project (same shape as create response).
`400` if validation fails.
`403` if not admin.
`404` if project not found.

---

### `DELETE /projects/:id` — **Admin only**
Response `200`, `data: null`. Cascades — deletes all memberships and tasks.
`403` if not admin.
`404` if project not found.

---

### `POST /projects/:id/members` — **Admin only**
Add a user to the project.

Request:
```json
{ "userId": "uuid-of-existing-user" }
```
Response `201`:
```json
{ "success": true, "message": "Member added",
  "data": { "userId": "...", "projectId": "...", "createdAt": "...",
    "user": { "id": "...", "name": "...", "email": "...", "role": "MEMBER", "isVerified": true, "createdAt": "..." }
  }
}
```
`404` if project or user not found.
`409` if user is already a member.

---

### `DELETE /projects/:id/members/:userId` — **Admin only**
Remove a user from the project.

Response `200`, `data: null`.
`404` if the membership doesn't exist.

---

## 7. Tasks endpoints (`/tasks/*`)

### Access rules
| Role | List / View | Create | Full Edit | Status-only Edit | Delete | Assign to non-member |
|---|---|---|---|---|---|---|
| Admin | All tasks, any project | ✅ anywhere | ✅ anywhere | ✅ anywhere | ✅ anywhere | ❌ 400 (data-consistency invariant) |
| Member (creator) | Only tasks in projects they belong to | ✅ in own projects | ✅ own tasks | ✅ own tasks (via `/status`) | ✅ own tasks | ❌ 400 (same invariant) |
| Member (assignee, not creator) | same | same | ❌ 403 | ✅ own tasks (via `/status`) | ❌ 403 | ❌ 400 |
| Member (neither) | same | same | ❌ 403 | ❌ 403 | ❌ 403 | ❌ 400 |

### Authorization header
Same scheme as all other endpoints — `` `${scheme} ${accessToken}` `` (see §1). Access is membership-based: a `MEMBER` who doesn't belong to a task's project gets `404` on single-resource fetches and mutations, and an empty page on `GET /tasks` with a `projectId` filter for a project they can't see. However, even with project access, full edit/delete rights are further scoped to the task's **creator** or an **Admin**, and status-only write is additionally granted to the task's **assignee** (via the dedicated `/status` endpoint). Members who belong to the project but are neither creator nor assignee get `403` on all write operations.

---

### `GET /tasks`

Query params (all optional):
| Param | Type | Description |
|---|---|---|
| `page` | integer, default 1 | Page number |
| `limit` | integer, default 20, max 100 | Items per page |
| `projectId` | uuid | Filter by project |
| `status` | `TODO` / `IN_PROGRESS` / `DONE` | Filter by status |
| `priority` | `LOW` / `MEDIUM` / `HIGH` | Filter by priority |
| `assigneeId` | uuid | Filter by assignee |

Response `200`:
```json
{ "success": true, "message": "Success",
  "data": [
    { "id": "uuid", "title": "Implement login", "description": "JWT-based auth", "status": "TODO",
      "priority": "HIGH", "dueDate": "2026-08-15T00:00:00Z", "projectId": "uuid",
      "creatorId": "uuid", "assigneeId": "uuid",
      "createdAt": "2026-...", "updatedAt": "2026-...",
      "creator": { "id": "uuid", "name": "Admin", "email": "admin@example.com", "role": "ADMIN", "isVerified": true, "createdAt": "..." },
      "assignee": { "id": "uuid", "name": "Member", "email": "member@example.com", "role": "MEMBER", "isVerified": true, "createdAt": "..." } }
  ],
  "meta": { "page": 1, "limit": 20, "total": 10, "totalPages": 1 } }
```

---

### `GET /tasks/my`

Returns only tasks assigned to the current caller (`assigneeId === caller.id`). Implicitly scoped — no need to pass `assigneeId`.

Query params (all optional):
| Param | Type | Description |
|---|---|---|
| `page` | integer, default 1 | Page number |
| `limit` | integer, default 20, max 100 | Items per page |
| `projectId` | uuid | Filter by project |
| `status` | `TODO` / `IN_PROGRESS` / `DONE` | Filter by status |
| `priority` | `LOW` / `MEDIUM` / `HIGH` | Filter by priority |

Response `200` — same shape as `GET /tasks` including `meta`.

---

### `GET /tasks/:id`

Get a single task. Members who don't belong to the task's project get `404`.

Response `200` — same shape as a single item in the list above. `404` if not found or not accessible.

---

### `POST /tasks`

Create a task in a project.

Request:
```json
{ "projectId": "uuid", "title": "Implement login", "description": "JWT-based auth",
  "status": "TODO", "priority": "HIGH", "dueDate": "2026-08-15T00:00:00Z", "assigneeId": "uuid" }
```
Only `projectId` and `title` are required; everything else is optional.

Response `201` — the created task (same shape as list item, but without `project`).
- `400` — validation error, or `assigneeId` is not a member of the project.
- `404` — project not found or not accessible.

---

### `PATCH /tasks/:id`

Update a task. At least one field required.

Request:
```json
{ "status": "IN_PROGRESS", "assigneeId": null }
```

`assigneeId` can be set to `null` to explicitly un-assign the task. Omit the field to leave assignee unchanged.

Response `200` with the updated task. `400` / `404` same as create. **`403` if the caller is neither the task's creator nor an Admin** — the assignee must use `PATCH /tasks/:id/status` instead.

---

### `PATCH /tasks/:id/status`

Dedicated endpoint to update only the `status` field. Useful for drag-and-drop kanban-style UIs.

Request:
```json
{ "status": "DONE" }
```

Response `200` with the updated task. `400` if validation fails or status is invalid. **`403` if the caller is neither the task's creator/assignee nor an Admin.** `404` if not found or not accessible.

---

### `DELETE /tasks/:id`

Response `200`, `data: null`. **`403` if the caller is neither the task's creator nor an Admin.** `404` if not found or not accessible.

---

## 8. Frontend integration checklist

- [ ] Store `{ accessToken, refreshToken, scheme }` together after login/verify/refresh; clear all three on logout or on a 401 from `/refresh`.
- [ ] Build every authenticated request's header as `` `${scheme} ${accessToken}` `` — **not** `Bearer`.
- [ ] Implement a `/verify-email` frontend route that reads `?token=&email=` from the URL and calls `POST /auth/verify-email` with just `{ token }`.
- [ ] Handle `403 "Email not verified"` on login distinctly from `401` — offer a resend-verification action, not just "wrong password".
- [ ] Implement the 3-screen forgot-password flow (request OTP → enter OTP → set new password), passing the `resetToken` from step 2 into step 3 without asking the user to see/copy it.
- [ ] On any `401` from a protected call, attempt one `POST /auth/refresh`; if that also fails, force logout.
- [ ] Role-gate Admin-only UI (user management, and later project creation) based on the `role` field from `GET /auth/me` — but always let the backend be the real enforcement (`403` responses), the frontend gating is UX-only.
- [ ] Paginate list views (`/users`, `/projects`, `/tasks`) using `page`/`limit` query params; handle `meta.totalPages` to render page controls.
- [ ] Full request/response schemas with examples are also live at `/api/docs` (Swagger UI) if anything here is ambiguous.
