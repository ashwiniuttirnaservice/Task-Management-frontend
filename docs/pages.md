# Pages & Routes

All protected pages live under `app/(dashboard)/` and are wrapped by `ClientShell` → `AuthGuard`.

## Public

| Route    | File                | Notes                                                                      |
| -------- | ------------------- | -------------------------------------------------------------------------- |
| `/login` | `app/login/page.js` | Shows spinner while `authLoading`; redirects away if already authenticated |

## Admin-only

| Route        | File                            | Server Data Loaded                   | Purpose                                                  |
| ------------ | ------------------------------- | ------------------------------------ | -------------------------------------------------------- |
| `/dashboard` | `(dashboard)/dashboard/page.js` | `getTasks`, `getTeam`                | Summary stats, task overview                             |
| `/tasks`     | `(dashboard)/tasks/page.js`     | `getTasks`, `getTeam`, `getProjects` | Full task management — add, edit, delete, filter, export |
| `/members`   | `(dashboard)/members/page.js`   | `getTeam`, `getTasks`, `getProjects` | Team member CRUD; projects multi-select                  |
| `/projects`  | `(dashboard)/projects/page.js`  | `getProjects`, `getTeam`             | Project management — resources, member assignment        |
| `/reports`   | `(dashboard)/reports/page.js`   | `getReport("daily")`                 | Daily / weekly productivity report toggle                |

`/projects/[id]` (`(dashboard)/projects/[id]/page.js`) is the module page: it loads `getProject`, `getModuleTree`, `getTeamList`, `getProjects` on the server and renders `ProjectDetailView`. **Employees can open it too** (read-only, their own tasks and counts); see "Project page" below.

Visiting any admin route as an employee triggers `AuthGuard` to redirect to `/my-tasks`.

## Employee-only

| Route       | File                           | Server Data Loaded                     | Purpose                                               |
| ----------- | ------------------------------ | -------------------------------------- | ----------------------------------------------------- |
| `/my-tasks` | `(dashboard)/my-tasks/page.js` | `getMyTasks` (auto-scoped server-side) | Own assigned tasks — read-only with status update     |
| `/profile`  | `(dashboard)/profile/page.js`  | `getMyProfile`                         | Own details: name, position, email, assigned projects |

## Root

| Route | Behaviour                                          |
| ----- | -------------------------------------------------- |
| `/`   | `app/page.js` — immediate `redirect("/dashboard")` |

After login, the redirect destination is determined by role:

- `admin` → `/dashboard`
- `employee` → `/my-tasks`

## Project page (`/projects/[id]`)

Query string (all optional, all survive navigation):

| Param     | Values                                  | Meaning                                                                                  |
| --------- | --------------------------------------- | ---------------------------------------------------------------------------------------- |
| `module`  | module id                               | Selected module/submodule; tasks shown include all its submodules. A stale id is dropped with a toast. |
| `view`    | `tree` \| `path` \| `cards` \| `diagram` | Module view. **Tree = no `view` param.** An explicit `?view=` (even invalid → Tree) always beats the remembered view; with no param, the view stored in `taskpilot_module_view` is applied via `router.replace`. |

Layout, top to bottom:

1. **Header** — back link, project name, status, key, *Add task here* (admin; prefilled with project + selected module; short label "Add task" on phones).
2. **Context bar** (sticky under the 65px Topbar, `top-[65px]`) — breadcrumb `Project › Module › Submodule` (middle crumbs collapse to "…" below 768px; project crumb is plain text when nothing is selected) and the view switcher (segmented control from 640px, a "Module view" select below).
3. **Module view** — ≥ 1024px: Tree is a left column; Path / Cards / Diagram sit in a bounded *Modules* panel (Hide modules / Show modules). < 1024px: a **Modules** button opens the view in a bottom sheet; choosing a module closes it. Path, Cards and Diagram nodes show a red "N overdue" badge when a module (including its submodules) has overdue tasks.
4. **Task pane** — title row (Assignee filter for admins, Cards | List toggle, pagination), summary strip (Total / Pending / In progress / Completed / Overdue chips that double as status filters + progress bar), then task cards or compact rows.

Views are display-only (select/navigate); editing (add, rename, move, archive, delete) is in the Tree's "⋯" menu, admin only.
