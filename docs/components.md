# Key Components

## Layout & Shell

### `ClientShell`

Wraps every dashboard page. Renders `AuthGuard`, `Sidebar`, `Topbar`, footer, and all modals. Admin-only modals (`TaskModal`, `TeamModal`, `ProjectModal`) are conditionally mounted based on `isAdmin` from `AuthContext`. `StatusModal` is always mounted (employees need it).

### `AuthGuard`

Client component that gates access. Shows a spinner while `authLoading` is true, redirects to `/login` if unauthenticated, and redirects employees away from admin-only paths to `/my-tasks`.

### `Sidebar`

Role-based navigation:

- **Admin**: Dashboard, Task Management, Reports, Team Members, Projects + Clear All Data
- **Employee**: My Tasks, My Profile

Uses `usePathname` to highlight the active route. Mobile: slides in from the left, controlled by `UIContext.sidebarOpen`.

### `Topbar`

Sticky header with page title, global search input (debounced — navigates to `/tasks` 400ms after typing stops, only when not already there), and an Add Task button (admin only). User dropdown shows name, email, and Sign Out.

---

## Task Components

### `TasksSection`

Admin task list. Receives `initialTasks`, `initialTeam`, `initialProjects` from the RSC. Manages its own filter state (member, project, priority, status, search) with 400ms debounce on search. Uses `useQuery` with the full filter set as the query key — refetches whenever filters change or when the task/status modal closes.

Renders tasks grouped into **Today / Upcoming / Past** buckets as cards. Supports Excel export via `lib/excelExport.js`.

**Notable**: pushes team and project snapshots into UIContext on mount so TaskModal dropdowns have fresh data.

### `EmployeeTasksSection`

Read-only version of TasksSection for employees. Same bucket layout. Filters: priority, status, search only (no member filter — employees only ever see their own tasks). The only action available is opening `StatusModal` to update status.

### `TaskCard` (inside TasksSection / EmployeeTasksSection)

Individual task card. Shows title, description (clamped 2 lines), priority badge, status badge, project name, assigned member avatar stack, deadline. Overdue tasks show a red warning icon. Admin cards have Edit and Delete buttons; employee cards have only the status update button. Cards also show a module chip (`moduleName`, full path in its `title`). The root element has `data-testid="task-card"`.

---

## Project / Module Page Components

`ProjectDetailView` only composes; each concern lives in its own file.

| Component / file                  | Role                                                                                                                                                                 |
| --------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ProjectDetailView`               | Reads `?module` / `?view`, loads the selected module's tasks (`["tasks","project",id,module]`), owns filter state, composes everything below. Tasks are fully loaded client-side; pagination (9 per page) and filtering are client-side. |
| `ModuleTree`                      | Tree view with the admin "⋯" menu (move up/down, move to…, rename, archive/restore, delete) and inline add. Query key `["modules", projectId]`.                         |
| `ModulePathView`                  | Path view: children of the selected module as cards; click drills in; "Up one level".                                                                                  |
| `ModuleCardsView`                 | Cards view: nested colour-tinted cards, 3 levels deep, deeper levels become a "+N more" chip.                                                                          |
| `OverdueBadge`                    | Red "N overdue" pill from the tree's `overdueCount` (rolled up by the API, employee-scoped); shown on Path cards, Cards cards, Diagram nodes (and the project root node); hidden at 0. |
| `ModuleDiagramView`               | Diagram view: org chart in CSS (no chart library). Zoom 40–150% (CSS transform + sized wrapper), Fit / 100%, auto-fit on open, Ctrl/Cmd+wheel zoom, mouse drag-to-pan on empty background, per-node collapse, scrolls the selected node into view. |
| `ModuleViewSwitcher`              | Tree \| Path \| Cards \| Diagram: buttons (`view-<name>`) from 640px, `<select>` (`view-select`) below.                                                              |
| `ModuleBreadcrumb`                | Breadcrumb for the context bar (truncation, clickable crumbs).                                                                                                        |
| `ModulesPanel`                    | Bounded (`max-h-[min(420px,50vh)]`), collapsible wrapper for Path/Cards (Diagram scrolls itself). State in `taskpilot_module_panel`.                                    |
| `ModulesSheet`                    | Bottom-sheet wrapper (below 1024px) on `Modal placement="bottom"`; closes on Esc, backdrop, Close button; focus returns to the "Modules" button.                        |
| `ModuleTaskSummary`               | Summary strip; chips are buttons with `aria-pressed` when `onFilter` is given. Counts come from `lib/taskSummary.js` (`Overdue` overlaps Pending/In progress, same rule as the cards). |
| `TaskCard` / `TaskRow`            | Cards layout / compact List layout; same data and handlers (`onStatus`, `onEdit`, `onDelete`, `isAdmin`). Employees get no Edit/Delete.                                |
| `DashboardModules`                | Dashboard card: top-level modules that need attention first.                                                                                                          |

Filters live in local state (not the URL): status chip (`all | pending | inProgress | completed | overdue`) and assignee (admin only). They reset when the selected module changes; page resets to 1 on any filter change. The Assignee filter also narrows the summary counts.

Reusable bits: `lib/useStoredState.js` (localStorage-backed string state; first render uses the default, stored value loaded in an effect, invalid values rejected by a `validate` callback), `lib/useMediaQuery.js` (`useSyncExternalStore`; server/first render assume desktop), `lib/moduleTree.js` (pure helpers, incl. `MODULE_VIEWS`, `normalizeView`).

---

## Modals

### `Modal` placement

`Modal` (composition API, `createPortal`) is a centred dialog by default. Opt-in props: `placement="bottom"` (full-width bottom sheet with slide-up animation, no floating close button) and `closeOnEscape` (Escape calls `onClose`). Other modals are unaffected.

### `TaskModal`

Admin-only. Create/edit tasks. Multi-member select (Google Calendar-style dropdown — search, checkbox list, avatar tags). `startTime`/`endTime` optional. Zod-validated via `react-hook-form`.

### `TeamModal`

Admin-only. Create/edit team members. Fields: name, role, position, working email, personal email, contact numbers, **login password** (plain text, visible — leave blank to keep existing; on save, API sends the password to the member by email), projects multi-select.

### `ProjectModal`

Admin-only. Create/edit projects. Fields: name, description, status, dates, resources (repeatable — title/type/category/url/description), members multi-select.

### `StatusModal`

Available to all roles. Lets any authenticated user update a task's status to Pending, In Progress, or Completed. Calls `updateTaskStatus` server action which hits `PATCH /api/tasks/:id/status`.

---

## Forms & Validation

All modals use `react-hook-form` with `zodResolver`. Schemas live in `lib/schemas.js` and mirror the backend Zod schemas in `api/validators/schemas.js`. Optional string fields use `z.preprocess((v) => v ?? "", ...)` to guard against `undefined` before the type check.

---

## Packages Reference

| Package                 | Used For                                                |
| ----------------------- | ------------------------------------------------------- |
| `next`                  | Framework, App Router, Server Actions, `revalidatePath` |
| `react`                 | UI, hooks                                               |
| `@tanstack/react-query` | Client-side data fetching and cache invalidation        |
| `axios`                 | Browser HTTP client (`lib/api.js`)                      |
| `react-hook-form`       | Form state and submission                               |
| `@hookform/resolvers`   | Zod adapter for react-hook-form                         |
| `zod`                   | Schema validation (forms + server actions)              |
| `lucide-react`          | All icons — no other icon library used                  |
| `@tailwindcss/forms`    | Base form element styles for Tailwind                   |
| `xlsx`                  | Excel export in TasksSection                            |
