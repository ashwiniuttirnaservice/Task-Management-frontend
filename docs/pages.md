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
