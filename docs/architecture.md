# Frontend Architecture

## Data Fetching Strategy

Two distinct layers handle data fetching — one server-side, one client-side.

### Server-side (RSC initial load)

`lib/serverApi.js` runs only on the server. It reads the `token` httpOnly cookie via `next/headers` and passes it as a `Cookie` header on every fetch. All page-level async RSCs (`app/(dashboard)/*/page.js`) call it to get initial data, which is passed as props to client components.

```
page.js (async RSC)
  └── serverApi.getTeam() / getTasks() / getProjects()
        └── fetch(API_URL, { Cookie: token, cache: "no-store" })
```

### Client-side (filter-driven / real-time)

`lib/api.js` is an Axios instance (`withCredentials: true`) used in the browser. A 401 interceptor redirects to `/login` for any failed authenticated call except `/auth/me`.

TanStack Query (`useQuery`) drives client components that need re-fetching on filter changes or after mutations:

- `TasksSection` — query key includes all active filters; refetches on filter change and on task/status modal close
- `EmployeeTasksSection` — same pattern, employee-scoped
- `ReportsSection` — refetches on range toggle

### Mutations

All writes go through **Server Actions** (`actions/*.js`). Each action:

1. Reads the cookie server-side and calls the API with `fetch`
2. Calls `revalidatePath()` on success to bust the RSC cache
3. Returns `{ success: true }` or `{ error: "message" }` — never throws

Client components call actions inside `useTransition` to get the pending state.

---

## Auth Flow

```
Browser visits any (dashboard) route
  → ClientShell renders AuthGuard
  → AuthGuard reads authLoading + isAuthenticated from AuthContext
  → while authLoading: show full-screen spinner
  → if !isAuthenticated: router.replace("/login")
  → if employee on admin-only path: router.replace("/my-tasks")
  → otherwise: render children
```

**AuthContext** (`context/AuthContext.js`):

- Calls `GET /api/auth/me` on mount to restore session from cookie
- `authLoading` is `true` until that call settles
- `login(email, password)` calls the API, sets user state, and returns the user object so callers can redirect based on role
- Exposes: `user`, `isAuthenticated`, `isAdmin`, `authLoading`, `login`, `logout`

**Admin-only paths** (employees are blocked): `/dashboard`, `/tasks`, `/members`, `/projects`, `/reports`

---

## UIContext

`context/UIContext.js` holds all shared UI state that multiple components need to coordinate:

| State                                | Purpose                                               |
| ------------------------------------ | ----------------------------------------------------- |
| `sidebarOpen`                        | Mobile sidebar toggle                                 |
| `theme` / dark mode                  | `body.dark-mode` class toggle                         |
| `toasts`                             | Global toast queue                                    |
| `taskModalOpen`, `editingTask`       | Open task modal in add or edit mode                   |
| `statusModalTask`                    | Task currently open in StatusModal                    |
| `teamModalOpen`, `editingMember`     | Open team modal                                       |
| `projectModalOpen`, `editingProject` | Open project modal                                    |
| `teamListForModal`                   | Snapshot of team list passed to TaskModal dropdown    |
| `projectListForModal`                | Snapshot of project list passed to TeamModal dropdown |
| `search`                             | Global search string (synced with Topbar input)       |

Page-level sections push their initial data into UIContext snapshots on mount (via `setTeamListForModal`, `setProjectListForModal`) so modals have the latest data without an extra fetch.

---

## RSC + Server Actions Pattern

```
// page.js — async RSC
export default async function TasksPage() {
  const tasks    = await serverApi.getTasks();   // server fetch
  const team     = await serverApi.getTeam();
  return <TasksSection initialTasks={tasks} initialTeam={team} />;
}

// TasksSection.js — "use client"
// Receives initialData, hands it to useQuery as seed,
// then manages its own filter/refetch lifecycle.
```

This avoids a client-side loading flash on first paint while still allowing full interactivity after hydration.
