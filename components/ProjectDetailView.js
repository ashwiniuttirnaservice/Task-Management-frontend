"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, ChevronRight, ClipboardX, FolderTree, Hash, Loader2, Plus } from "lucide-react";
import { useUI } from "@/context/UIContext";
import { useAuth } from "@/context/AuthContext";
import { deleteTask } from "@/actions/taskActions";
import { api } from "@/lib/api";
import { confirmDelete } from "@/lib/confirm";
import { findNode, flattenTree, normalizeView, pathTo } from "@/lib/moduleTree";
import { STATUS_STYLES } from "@/lib/projectConstants";
import ModuleTree, { moduleTreeQuery } from "@/components/ModuleTree";
import ModuleCardsView from "@/components/ModuleCardsView";
import ModuleDiagramView from "@/components/ModuleDiagramView";
import ModulePathView from "@/components/ModulePathView";
import ModuleViewSwitcher from "@/components/ModuleViewSwitcher";
import TaskCard from "@/components/TaskCard";
import Pagination from "@/components/Pagination";

const PAGE_SIZE = 9;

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

    const view = normalizeView(searchParams.get("view"));
    const setView = useCallback(
        (v) => {
            const params = new URLSearchParams(searchParams.toString());
            if (v === "tree") params.delete("view");
            else params.set("view", v);
            const qs = params.toString();
            router.push(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
        },
        [router, pathname, searchParams]
    );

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

    const [page, setPage] = useState(1);
    useEffect(() => setPage(1), [selected]);
    const totalPages = Math.max(1, Math.ceil(tasks.length / PAGE_SIZE));
    useEffect(() => {
        if (page > totalPages) setPage(totalPages);
    }, [page, totalPages]);
    const pageTasks = tasks.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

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

    return (
        <section className="space-y-4">
            {/* ── header ─────────────────────────────────────────────────── */}
            <div className="bg-surface border border-border rounded-2xl shadow-sm px-4 py-3 flex flex-wrap items-center gap-3">
                <Link
                    href={isAdmin ? "/projects" : "/my-tasks"}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-text-secondary hover:text-primary"
                >
                    <ArrowLeft size={13} /> {isAdmin ? "Projects" : "My Tasks"}
                </Link>
                <span className="w-px h-4 bg-border" />
                <h2 className="text-base font-semibold text-text-primary font-display leading-tight">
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
                <div className="ml-auto">
                    <ModuleViewSwitcher view={view} onChange={setView} />
                </div>
                {isAdmin && (
                    <button
                        type="button"
                        onClick={() =>
                            openAddModalWith({
                                projectName: project.name,
                                projectId: project._id,
                                moduleId: selected || "",
                            })
                        }
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-primary to-primary-dark text-white text-xs font-semibold hover:-translate-y-px transition-all"
                        title={path ? `Add a task in ${path}` : "Add a task in this project"}
                    >
                        <Plus size={13} />
                        Add task{path ? " here" : ""}
                    </button>
                )}
            </div>

            {/* ── split pane (Tree) / full-width view (Path, Cards, Diagram) ── */}
            <div
                className={
                    view === "tree"
                        ? "grid grid-cols-1 lg:grid-cols-[280px_minmax(0,1fr)] gap-4 items-start"
                        : "space-y-4"
                }
            >
                {view !== "tree" && (
                    <div
                        className="bg-surface border border-border rounded-2xl shadow-sm p-4 min-w-0"
                        data-testid={`module-view-${view}`}
                    >
                        {view === "path" ? (
                            <ModulePathView
                                tree={tree}
                                selected={selected}
                                onSelect={setModule}
                                isAdmin={isAdmin}
                            />
                        ) : view === "cards" ? (
                            <ModuleCardsView
                                tree={tree}
                                selected={selected}
                                onSelect={setModule}
                                isAdmin={isAdmin}
                            />
                        ) : (
                            <ModuleDiagramView
                                tree={tree}
                                selected={selected}
                                onSelect={setModule}
                                projectName={project.name}
                                isAdmin={isAdmin}
                            />
                        )}
                    </div>
                )}
                {view === "tree" && (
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
                    {selected && crumbs.length > 0 && (
                        <nav
                            aria-label="Module path"
                            data-testid="breadcrumb"
                            className="flex flex-wrap items-center gap-1 text-xs text-text-secondary"
                        >
                            <button
                                type="button"
                                data-testid="crumb-project"
                                onClick={() => setModule(null)}
                                className="font-semibold hover:text-primary"
                            >
                                {project.name}
                            </button>
                            {crumbs.map((c, i) => (
                                <span key={c._id} className="inline-flex items-center gap-1">
                                    <ChevronRight size={12} className="text-text-muted" />
                                    {i === crumbs.length - 1 ? (
                                        <span
                                            aria-current="page"
                                            className="font-semibold text-text-primary"
                                            data-testid="crumb-current"
                                        >
                                            {c.name}
                                        </span>
                                    ) : (
                                        <button
                                            type="button"
                                            data-testid={`crumb-${c.name}`}
                                            onClick={() => setModule(c._id)}
                                            className="font-semibold hover:text-primary"
                                        >
                                            {c.name}
                                        </button>
                                    )}
                                </span>
                            ))}
                        </nav>
                    )}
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
                                    : `${tasks.length} task${tasks.length !== 1 ? "s" : ""}`}
                            </span>
                        </h3>
                        {path && (
                            <span className="text-[11px] text-text-muted">
                                (includes submodules)
                            </span>
                        )}
                        {tasks.length > PAGE_SIZE && (
                            <div className="ml-auto">
                                <Pagination
                                    page={page}
                                    totalItems={tasks.length}
                                    pageSize={PAGE_SIZE}
                                    onPageChange={setPage}
                                />
                            </div>
                        )}
                    </div>

                    {isFetching && !taskData && (
                        <div className="flex items-center gap-2 py-4 text-sm text-text-muted">
                            <Loader2 size={14} className="animate-spin" />
                            Loading tasks…
                        </div>
                    )}

                    {taskData && tasks.length > 0 && (
                        <div
                            className={`grid gap-3 grid-cols-1 md:grid-cols-2 xl:grid-cols-3 transition-opacity ${isFetching ? "opacity-60" : ""}`}
                        >
                            {pageTasks.map((t) => (
                                <TaskCard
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
                            ))}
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
        </section>
    );
}
