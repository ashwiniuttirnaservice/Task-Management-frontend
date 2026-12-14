# User & Data Flows

## 1. App Boot / Session Restore

```
Browser loads any page
  └─ AppProvider mounts (QueryClient + AuthProvider + UIProvider)
       └─ AuthContext calls GET /api/auth/me
            ├─ authLoading = true  →  AuthGuard shows full-screen spinner
            ├─ 200 OK  →  setUser(data.user), authLoading = false
            │    └─ AuthGuard lets the page render
            └─ 401     →  setUser(null), authLoading = false
                 └─ AuthGuard redirects to /login
```

---

## 2. Login Flow

```
User visits /login
  └─ authLoading = true  →  spinner shown (no form flash)
       ├─ Already authenticated  →  redirect to /dashboard (admin)
       │                                          or /my-tasks (employee)
       └─ Not authenticated  →  login form renders

User submits email + password
  └─ POST /api/auth/login
       ├─ 401  →  show error banner, re-enable button
       └─ 200  →  JWT cookie set by API
                   AuthContext.setUser(user)
                   router.replace based on user.role
                     ├─ "admin"    →  /dashboard
                     └─ "employee" →  /my-tasks
```

---

## 3. Admin — Task Management Flow

```
/tasks page loads (RSC)
  └─ serverApi.getTasks()  +  getTeam()  +  getProjects()
       └─ TasksSection mounts with initialData

User types in search box
  └─ handleSearch debounces 400 ms
       └─ debouncedSearch updates query key
            └─ TanStack Query calls GET /api/tasks?search=...
                 └─ Results re-render Today / Upcoming / Past buckets

User opens Add Task modal
  └─ UIContext.openAddModal()
       └─ TaskModal renders
            └─ react-hook-form + Zod validation
                 └─ Submit → createTask server action
                      └─ POST /api/tasks
                           └─ revalidatePath("/tasks")
                                └─ TaskModal closes
                                     └─ useEffect detects modal close
                                          └─ queryClient.invalidateQueries(["tasks"])
                                               └─ TanStack refetches silently

User clicks status refresh icon on a card
  └─ UIContext.setStatusModalTask(task)
       └─ StatusModal renders
            └─ Submit → updateTaskStatus server action
                 └─ PATCH /api/tasks/:id/status
                      └─ revalidatePath + modal closes
                           └─ queryClient.invalidateQueries(["tasks"])
```

---

## 4. Admin — Member Management Flow

```
/members page loads (RSC)
  └─ serverApi.getTeam()  +  getTasks()  +  getProjects()
       └─ TeamSection mounts; pushes lists into UIContext for modals

Admin clicks Add Member
  └─ TeamModal renders
       ├─ Optional: set Login Password (plain text — employee gets email)
       └─ Submit → createMember server action
            └─ POST /api/team  →  member created
                 ├─ if password set  →  API emails plain-text password
                 └─ else             →  API sends welcome email
                      └─ revalidatePath("/members")

Admin edits a member and sets a new password
  └─ PUT /api/team/:id  (password field included)
       └─ API updates member.password (plain text)
            └─ sendPasswordEmail fires (fire-and-forget)
```

---

## 5. Employee — My Tasks Flow

```
Employee logs in  →  redirected to /my-tasks

/my-tasks page loads (RSC)
  └─ serverApi.getMyTasks()
       └─ GET /api/tasks  (backend auto-filters by req.user._id)
            └─ EmployeeTasksSection mounts with initialData

Employee applies priority/status filter
  └─ TanStack Query refetches GET /api/tasks?priority=High
       └─ backend still scopes to this employee only

Employee clicks status icon on a card
  └─ StatusModal renders (always available, not admin-gated)
       └─ PATCH /api/tasks/:id/status
            └─ queryClient.invalidateQueries(["my-tasks"])
```

---

## 6. Employee — Profile Flow

```
Employee visits /profile  (RSC)
  └─ serverApi.getMyProfile()
       └─ GET /api/team/me  →  returns req.user + their assigned projects
            └─ Profile page renders:
                 ├─ Avatar, name, position badge, active status
                 ├─ Contact details (email, phone)
                 └─ Assigned projects as tags
```

---

## 7. Role-Based Access Control

```
Every page inside (dashboard) goes through AuthGuard

AuthGuard checks on every pathname change:
  ├─ Not authenticated          →  /login
  ├─ Employee on admin-only path →  /my-tasks
  │    Admin-only: /dashboard, /tasks, /members, /projects, /reports
  └─ Otherwise                  →  render page

Sidebar nav is also role-gated (rendered after auth resolves):
  ├─ Admin    →  Dashboard, Task Management, Reports, Team Members, Projects
  └─ Employee →  My Tasks, My Profile

API enforces the same roles independently:
  ├─ protect middleware   →  any authenticated user
  ├─ requireRole("admin") →  POST/PUT/DELETE on tasks, team, projects
  └─ employee getTasks    →  backend ignores ?member= and uses req.user._id
```

---

## 8. Project Page — Modules Flow

```
/projects/[id]?module=<id>&view=<view>
  ├─ RSC loads project + module tree + team + projects  (employees allowed, read-only)
  ├─ no ?view and a stored view ≠ tree  →  router.replace(?view=stored)   (Back does not loop)
  ├─ ?module selects a node → tasks query ["tasks","project",id,module]
  │       (API includes all descendant submodules; employees get only their own)
  ├─ view switcher / module click → router.push (view change also writes taskpilot_module_view)
  ├─ ≥ 1024px: Tree column or Modules panel      < 1024px: "Modules" button → bottom sheet
  ├─ tree nodes carry taskCount / doneCount / overdueCount (rolled up by the API); Path, Cards and Diagram
  │       nodes show an OverdueBadge when overdueCount > 0 (same rule as the Overdue chip)
  ├─ summary chips + Assignee select filter the loaded tasks (local state, reset on module change)
  └─ task/status modal closes → invalidate ["tasks"] and ["modules"] so counts update everywhere
```

Admin edits happen in the Tree menu (server actions in `actions/moduleActions.js` → `/projects/:id/modules`, `/modules/:id/...`); the task form has Module + Submodule selects and "+ New module / submodule" inline creation.

---

## 9. Global Search Flow

```
User types in Topbar search input
  └─ setSearch(val) updates UIContext immediately (input stays responsive)
       └─ debounce 400 ms fires once after user stops typing
            └─ if not already on /tasks → router.push("/tasks")
                 └─ /tasks page renders with TasksSection
                      └─ user types in TasksSection's own search box
                           └─ debounce 400 ms → api.getTasks({ search })
```
