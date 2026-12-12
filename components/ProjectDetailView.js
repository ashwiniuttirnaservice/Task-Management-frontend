"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, ClipboardX, FolderTree, Hash, Loader2, Plus } from "lucide-react";
import { useUI } from "@/context/UIContext";
import { useAuth } from "@/context/AuthContext";
import { deleteTask } from "@/actions/taskActions";
import { api } from "@/lib/api";
import { confirmDelete } from "@/lib/confirm";
import { findNode, flattenTree, MODULE_VIEWS, normalizeView, pathTo } from "@/lib/moduleTree";
import useStoredState from "@/lib/useStoredState";
import useMediaQuery from "@/lib/useMediaQuery";
import { assigneesOf, matchesAssignee, matchesStatusFilter } from "@/lib/taskSummary";
import { STATUS_STYLES } from "@/lib/projectConstants";
import ModuleTree, { moduleTreeQuery } from "@/components/ModuleTree";
import ModuleBreadcrumb from "@/components/ModuleBreadcrumb";
import ModuleCardsView from "@/components/ModuleCardsView";
import ModuleDiagramView from "@/components/ModuleDiagramView";
import ModulePathView from "@/components/ModulePathView";
import ModuleTaskSummary from "@/components/ModuleTaskSummary";
import ModulesPanel from "@/components/ModulesPanel";
import ModulesSheet from "@/components/ModulesSheet";
import ModuleViewSwitcher from "@/components/ModuleViewSwitcher";
import TaskCard from "@/components/TaskCard";
import TaskRow from "@/components/TaskRow";
import Pagination from "@/components/Pagination";

const PAGE_SIZE = 9;
const VIEW_KEY = "taskpilot_module_view";
const LAYOUT_KEY = "taskpilot_task_layout";

export default function ProjectDetailView({
    project,
    initialTree = [],
    initialTeam = [],
    initialProjects = [],
}) {
    const {
        openEditModal,
        openAddModalWith,
        setStatusModalTask,
        showToast,
        setTeamListForModal,
        setProjectListForModal,
        taskModalOpen,
        statusModalTask,
    } = useUI();
    const { isAdmin } = useAuth();
    const queryClient = useQueryClient();
    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();
    const [, startTransition] = useTransition();

    // lists the (admin) task modal needs when a task is edited from this page
    useEffect(() => setTeamListForModal(initialTeam), [initialTeam, setTeamListForModal]);
    useEffect(
        () => setProjectListForModal(initialProjects),
        [initialProjects, setProjectListForModal]
    );

    // ── selected module lives in the URL: ?module=<id> ────────────────────
    const moduleParam = searchParams.get("module") || null;

    const { data: tree = initialTree, isFetched: treeLoaded } = useQuery({
        ...moduleTreeQuery(project._id),
        initialData: initialTree,
    });
    const selectedNode = useMemo(
        () => (moduleParam ? findNode(tree, moduleParam) : null),
        [tree, moduleParam]
    );
    // a stale / deleted id in the URL falls back to "all tasks"
    const staleParam = !!moduleParam && treeLoaded && !selectedNode;
    const selected = staleParam ? null : moduleParam;

    // ≥ lg: Tree is a left column, other views a panel above the tasks.
    // < lg: tasks are the main screen and the module view opens in a bottom sheet ("Modules" button).
    const isDesktop = useMediaQuery("(min-width: 1024px)", true);
    const [sheetOpen, setSheetOpen] = useState(false);
    const openModulesRef = useRef(null);
    const wasSheetOpen = useRef(false);
    useEffect(() => {
        if (isDesktop) setSheetOpen(false);
    }, [isDesktop]);
    // closing the sheet hands focus back to the "Modules" button that opened it
    useEffect(() => {
        if (wasSheetOpen.current && !sheetOpen) openModulesRef.current?.focus();
        wasSheetOpen.current = sheetOpen;
    }, [sheetOpen]);

    // ── view: ?view= in the URL always wins; otherwise the remembered one (localStorage) ──
    // Tree is "no ?view param". A stored non-tree view is applied with router.replace after mount.
    const [storedView, setStoredView, storedLoaded] = useStoredState(
        VIEW_KEY,
        "tree",
        (v) => MODULE_VIEWS.includes(v)
    );
    const viewParam = searchParams.get("view");
    const view = viewParam !== null ? normalizeView(viewParam) : storedView;
    const setView = useCallback(
        (v) => {
            setStoredView(v); // remember the choice (Tree too, so it can override a stored Path)
            const params = new URLSearchParams(searchParams.toString());
            if (v === "tree") params.delete("view");
            else params.set("view", v);
            const qs = params.toString();
            router.push(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
        },
        [router, pathname, searchParams, setStoredView]
    );
    useEffect(() => {
        if (!storedLoaded || viewParam !== null || storedView === "tree") return;
        const params = new URLSearchParams(searchParams.toString());
        params.set("view", storedView);
        router.replace(`${pathname}?${params.toString()}`, { scroll: false });
    }, [storedLoaded, viewParam, storedView]); // eslint-disable-line react-hooks/exhaustive-deps

    const setModule = useCallback(
        (id) => {
            const params = new URLSearchParams(searchParams.toString());
            if (id) params.set("module", id);
            else params.delete("module");
            const qs = params.toString();
            router.push(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
        },
        [router, pathname, searchParams]
    );

    useEffect(() => {
        if (staleParam) {
            showToast("That module no longer exists.", "info");
            router.replace(pathname, { scroll: false });
        }
    }, [staleParam]); // eslint-disable-line react-hooks/exhaustive-deps

    // ── tasks for the selected module (or the whole project) ──────────────
    const { data: taskData, isFetching } = useQuery({
        queryKey: ["tasks", "project", project._id, selected],
        queryFn: () =>
            selected
                ? api.getTasks({ moduleId: selected }) // backend includes all descendants
                : api.getTasks({ projects: [encodeURIComponent(project.name)] }),
        staleTime: 0,
    });
    const tasks = taskData?.tasks ?? [];

    // ── filters (local state, reset when the selected module changes) ─────
    const [statusFilter, setStatusFilter] = useState("all");
    const [assignee, setAssignee] = useState("");
    const [layout, setLayout] = useStoredState(LAYOUT_KEY, "cards", (v) => v === "cards" || v === "list");
    const assigneeOptions = useMemo(() => assigneesOf(tasks), [tasks]);
    // the assignee filter narrows everything (summary counts + list); the status chips narrow the list further
    const assigneeTasks = useMemo(() => tasks.filter((t) => matchesAssignee(t, assignee)), [tasks, assignee]);
    const visibleTasks = useMemo(
        () => assigneeTasks.filter((t) => matchesStatusFilter(t, statusFilter)),
        [assigneeTasks, statusFilter]
    );
    const filtersActive = statusFilter !== "all" || !!assignee;
    const clearFilters = () => {
        setStatusFilter("all");
        setAssignee("");
    };
    // an assignee that no longer appears in the loaded tasks (task deleted / reassigned) is dropped
    useEffect(() => {
        if (assignee && taskData && !assigneeOptions.some((m) => m._id === assignee)) setAssignee("");
    }, [assignee, assigneeOptions, taskData]);

    const [page, setPage] = useState(1);
    useEffect(() => {
        setPage(1);
        setStatusFilter("all");
        setAssignee("");
    }, [selected]);
    useEffect(() => setPage(1), [statusFilter, assignee]);
    const totalPages = Math.max(1, Math.ceil(visibleTasks.length / PAGE_SIZE));
    useEffect(() => {
        if (page > totalPages) setPage(totalPages);
    }, [page, totalPages]);
    const pageTasks = visibleTasks.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

    // refresh when the task / status modal closes (same pattern as TasksSection)
    const prevTaskModal = useRef(taskModalOpen);
    const prevStatusTask = useRef(statusModalTask);
    useEffect(() => {
        const closed =
            (prevTaskModal.current && !taskModalOpen) || (prevStatusTask.current && !statusModalTask);
        if (closed) {
            queryClient.invalidateQueries({ queryKey: ["tasks"] });
            queryClient.invalidateQueries({ queryKey: ["modules"] });
        }
        prevTaskModal.current = taskModalOpen;
        prevStatusTask.current = statusModalTask;
    }, [taskModalOpen, statusModalTask, queryClient]);

    function handleDelete(task) {
        confirmDelete({
            title: "Delete this task?",
            text: `"${task.title}" will be permanently removed.`,
        }).then((confirmed) => {
            if (!confirmed) return;
            startTransition(async () => {
                const result = await deleteTask(task._id);
                if (result.error) showToast(result.error, "danger");
                else {
                    showToast("Task deleted.", "danger");
                    queryClient.invalidateQueries({ queryKey: ["tasks"] });
                    queryClient.invalidateQueries({ queryKey: ["modules"] });
                }
            });
        });
    }

    const st = STATUS_STYLES[project.status] ?? STATUS_STYLES.planning;
    const crumbs = selected ? pathTo(tree, selected) : [];
    const path = selected ? flattenTree(tree).find((m) => m._id === selected)?.path : null;

    // Path / Cards / Diagram / Tree content; `onSelect` differs between the desktop panel and the mobile sheet
    function renderModuleView(onSelect) {
        if (view === "tree")
            return (
                <ModuleTree
                    projectId={project._id}
                    selected={selected}
                    onSelect={onSelect}
                    initialTree={initialTree}
                />
            );
        if (view === "path")
            return <ModulePathView tree={tree} selected={selected} onSelect={onSelect} isAdmin={isAdmin} />;
        if (view === "cards")
            return <ModuleCardsView tree={tree} selected={selected} onSelect={onSelect} isAdmin={isAdmin} />;
        return (
            <ModuleDiagramView
                tree={tree}
                selected={selected}
                onSelect={onSelect}
                projectName={project.name}
                isAdmin={isAdmin}
            />
        );
    }
    const selectFromSheet = (id) => {
        setModule(id);
        setSheetOpen(false);
    };

    return (
        <section className="space-y-4">
            {/* ── header ─────────────────────────────────────────────────── */}
            <div
                data-testid="project-header"
                className="bg-surface border border-border rounded-2xl shadow-sm px-4 py-3 flex flex-wrap items-center gap-3"
            >
                <Link
                    href={isAdmin ? "/projects" : "/my-tasks"}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-text-secondary hover:text-primary"
                >
                    <ArrowLeft size={13} /> {isAdmin ? "Projects" : "My Tasks"}
                </Link>
                <span className="w-px h-4 bg-border" />
                <h2 className="min-w-0 max-w-full truncate text-base font-semibold text-text-primary font-display leading-tight">
                    {project.name}
                </h2>
                <span
                    className={`inline-flex items-center gap-1 text-[0.65rem] font-semibold px-2 py-0.5 rounded-full border ${st.cls}`}
                >
                    <st.Icon size={9} />
                    {st.label}
                </span>
                {project.key && (
                    <span className="inline-flex items-center gap-0.5 text-[0.65rem] font-semibold px-2 py-0.5 rounded-full bg-border text-text-secondary">
                        <Hash size={9} />
                        {project.key}
                    </span>
                )}
                {isAdmin && (
                    <button
                        type="button"
                        data-testid="add-task-here"
                        onClick={() =>
                            openAddModalWith({
                                projectName: project.name,
                                projectId: project._id,
                                moduleId: selected || "",
                            })
                        }
                        className="ml-auto inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-primary to-primary-dark text-white text-xs font-semibold hover:-translate-y-px transition-all"
                        title={path ? `Add a task in ${path}` : "Add a task in this project"}
                    >
                        <Plus size={13} />
                        <span>
                            Add task
                            {path && <span className="hidden sm:inline"> here</span>}
                        </span>
                    </button>
                )}
            </div>

            {/* ── context bar: where you are (breadcrumb) + how you look at it (view switcher) ──
                 sticky under the Topbar (65px tall, z-[1020]) so both stay in reach on long task lists */}
            <div
                data-testid="context-bar"
                className="sticky top-[65px] z-10 bg-surface border border-border rounded-2xl shadow-sm px-4 py-2 flex flex-wrap items-center gap-x-3 gap-y-2"
            >
                <ModuleBreadcrumb projectName={project.name} crumbs={crumbs} onSelect={setModule} />
                <div className="ml-auto flex shrink-0 items-center gap-2">
                    {!isDesktop && (
                        <button
                            type="button"
                            ref={openModulesRef}
                            data-testid="open-modules"
                            aria-haspopup="dialog"
                            aria-expanded={sheetOpen}
                            onClick={() => setSheetOpen(true)}
                            className="inline-flex items-center gap-1.5 min-h-[40px] px-3 rounded-lg border border-border bg-bg text-xs font-semibold text-text-primary hover:text-primary hover:border-primary"
                        >
                            <FolderTree size={14} />
                            Modules
                        </button>
                    )}
                    <ModuleViewSwitcher view={view} onChange={setView} />
                </div>
            </div>

            {/* ── split pane (Tree) / full-width view (Path, Cards, Diagram) ── */}
            <div
                className={
                    view === "tree" && isDesktop
                        ? "grid grid-cols-1 lg:grid-cols-[280px_minmax(0,1fr)] gap-4 items-start"
                        : "space-y-4"
                }
            >
                {isDesktop && view !== "tree" && (
                    <ModulesPanel view={view} scroll={view !== "diagram"}>
                        {renderModuleView(setModule)}
                    </ModulesPanel>
                )}
                {isDesktop && view === "tree" && (
                    <aside className="bg-surface border border-border rounded-2xl shadow-sm p-3 lg:sticky lg:top-4 max-h-[calc(100vh-6rem)] overflow-y-auto">
                        <ModuleTree
                            projectId={project._id}
                            selected={selected}
                            onSelect={setModule}
                            initialTree={initialTree}
                        />
                    </aside>
                )}

                <div className="space-y-3 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                        <h3
                            className="flex items-center gap-1.5 text-sm font-semibold text-text-primary"
                            data-testid="pane-title"
                        >
                            <FolderTree size={14} className="text-text-muted" />
                            {crumbs.length ? crumbs[crumbs.length - 1].name : "All tasks in this project"}
                            <span className="text-xs font-normal text-text-muted">
                                {isFetching && !taskData
                                    ? ""
                                    : filtersActive
                                      ? `${visibleTasks.length} of ${tasks.length} tasks`
                                      : `${tasks.length} task${tasks.length !== 1 ? "s" : ""}`}
                            </span>
                        </h3>
                        {path && (
                            <span className="text-[11px] text-text-muted">
                                (includes submodules)
                            </span>
                        )}
                        <div className="ml-auto flex flex-wrap items-center gap-2">
                            {isAdmin && assigneeOptions.length > 0 && (
                                <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-text-secondary">
                                    Assignee
                                    <select
                                        data-testid="assignee-filter"
                                        value={assignee}
                                        onChange={(e) => setAssignee(e.target.value)}
                                        className="min-h-[36px] sm:min-h-[32px] rounded-lg border border-border bg-surface px-2 text-xs font-medium text-text-primary"
                                    >
                                        <option value="">All assignees</option>
                                        {assigneeOptions.map((m) => (
                                            <option key={m._id} value={m._id}>
                                                {m.name}
                                            </option>
                                        ))}
                                    </select>
                                </label>
                            )}
                            {tasks.length > 0 && (
                                <div
                                    role="group"
                                    aria-label="Task layout"
                                    data-testid="task-layout-toggle"
                                    className="inline-flex rounded-xl border border-border bg-bg p-0.5"
                                >
                                    {[
                                        ["cards", "Cards"],
                                        ["list", "List"],
                                    ].map(([key, label]) => (
                                        <button
                                            key={key}
                                            type="button"
                                            data-testid={`layout-${key}`}
                                            aria-pressed={layout === key}
                                            onClick={() => setLayout(key)}
                                            className={`px-3 min-h-[36px] sm:min-h-[28px] rounded-[10px] text-xs font-semibold transition-colors ${
                                                layout === key
                                                    ? "bg-primary text-white shadow-sm"
                                                    : "text-text-secondary hover:text-primary"
                                            }`}
                                        >
                                            {label}
                                        </button>
                                    ))}
                                </div>
                            )}
                            {visibleTasks.length > PAGE_SIZE && (
                                <Pagination
                                    page={page}
                                    totalItems={visibleTasks.length}
                                    pageSize={PAGE_SIZE}
                                    onPageChange={setPage}
                                />
                            )}
                        </div>
                    </div>

                    <ModuleTaskSummary
                        tasks={assigneeTasks}
                        activeFilter={statusFilter}
                        onFilter={setStatusFilter}
                        label={crumbs.length ? crumbs[crumbs.length - 1].name : "all tasks in this project"}
                        loading={!taskData}
                    />

                    {isFetching && !taskData && (
                        <div className="flex items-center gap-2 py-4 text-sm text-text-muted">
                            <Loader2 size={14} className="animate-spin" />
                            Loading tasks…
                        </div>
                    )}

                    {taskData && visibleTasks.length > 0 && (
                        <div
                            data-testid={layout === "list" ? "task-list" : "task-grid"}
                            className={
                                layout === "list"
                                    ? `flex flex-col gap-2 transition-opacity ${isFetching ? "opacity-60" : ""}`
                                    : `grid gap-3 grid-cols-1 md:grid-cols-2 xl:grid-cols-3 transition-opacity ${isFetching ? "opacity-60" : ""}`
                            }
                        >
                            {pageTasks.map((t) => {
                                const Item = layout === "list" ? TaskRow : TaskCard;
                                return (
                                    <Item
                                        key={t._id}
                                        task={t}
                                        onStatus={setStatusModalTask}
                                        onChanged={() => {
                                            queryClient.invalidateQueries({ queryKey: ["tasks"] });
                                            queryClient.invalidateQueries({ queryKey: ["modules"] });
                                        }}
                                        {...(isAdmin ? { onEdit: openEditModal, onDelete: handleDelete } : {})}
                                        isAdmin={isAdmin}
                                    />
                                );
                            })}
                        </div>
                    )}

                    {taskData && tasks.length > 0 && visibleTasks.length === 0 && (
                        <div
                            data-testid="no-filter-match"
                            className="bg-surface border border-border rounded-2xl shadow-sm py-12 text-center"
                        >
                            <ClipboardX size={32} className="text-text-muted opacity-30 mx-auto mb-3" />
                            <p className="text-sm text-text-muted">No tasks match this filter.</p>
                            <button
                                type="button"
                                data-testid="clear-filters"
                                onClick={clearFilters}
                                className="mt-3 px-3 py-1.5 rounded-lg border border-border text-xs font-semibold text-text-secondary hover:text-primary hover:border-primary"
                            >
                                Clear filters
                            </button>
                        </div>
                    )}

                    {taskData && tasks.length === 0 && (
                        <div className="bg-surface border border-border rounded-2xl shadow-sm py-14 text-center">
                            <ClipboardX size={36} className="text-text-muted opacity-30 mx-auto mb-3" />
                            <p className="text-sm text-text-muted">
                                {selected
                                    ? "No tasks in this module yet."
                                    : "No tasks in this project yet."}
                            </p>
                        </div>
                    )}
                </div>
            </div>

            {!isDesktop && (
                <ModulesSheet isOpen={sheetOpen} onClose={() => setSheetOpen(false)}>
                    {renderModuleView(selectFromSheet)}
                </ModulesSheet>
            )}
        </section>
    );
}
