"use client";

import { useState, useMemo, useRef, useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useUI } from "@/context/UIContext";
import { api } from "@/lib/api";
import { bucketOf, BUCKET_META, STATUS_META, PRIORITY_CLS } from "@/lib/taskTheme";
import TaskCard from "@/components/TaskCard";
import TaskTabs from "@/components/TaskTabs";
import FilterChip from "@/components/FilterChip";
import { Search, X, ClipboardX, Loader2, Flag, FolderTree, FolderOpen } from "lucide-react";
import Pagination from "@/components/Pagination";
export default function EmployeeTasksSection({ initialTasks = [] }) {
    const { setStatusModalTask, statusModalTask } = useUI();
    const queryClient = useQueryClient();

    const prevStatusTask = useRef(statusModalTask);
    useEffect(() => {
        if (prevStatusTask.current && !statusModalTask) {
            queryClient.invalidateQueries({ queryKey: ["my-tasks"] });
        }
        prevStatusTask.current = statusModalTask;
    }, [statusModalTask, queryClient]);

    const [search, setSearch] = useState("");
    const [filterPriority, setFilterPriority] = useState([]); // multi-select
    const [filterStatus, setFilterStatus] = useState([]); // multi-select
    const [filterModule, setFilterModule] = useState(""); // module id ("" = any)
    const [filterProject, setFilterProject] = useState(""); // project name ("" = any)

    const searchDebounceRef = useRef(null);
    const [debouncedSearch, setDebouncedSearch] = useState("");

    function handleSearch(val) {
        setSearch(val);
        clearTimeout(searchDebounceRef.current);
        searchDebounceRef.current = setTimeout(() => setDebouncedSearch(val), 400);
    }

    const queryKey = [
        "my-tasks",
        {
            priority: filterPriority,
            status: filterStatus,
            moduleId: filterModule,
            project: filterProject,
            search: debouncedSearch,
        },
    ];

    const { data: queryData, isFetching } = useQuery({
        queryKey,
        queryFn: () =>
            api.getTasks({
                priority: filterPriority,
                status: filterStatus,
                moduleId: filterModule,
                projects: filterProject ? [encodeURIComponent(filterProject)] : [],
                search: debouncedSearch,
            }),
        initialData: { tasks: initialTasks },
        staleTime: 0,
    });

    const tasks = queryData?.tasks ?? initialTasks;

    // Module options come from the employee's own tasks (no extra requests). They accumulate so
    // the list doesn't shrink while a module filter is active.
    const [knownModules, setKnownModules] = useState({});
    useEffect(() => {
        setKnownModules((prev) => {
            let next = prev;
            for (const t of [...initialTasks, ...tasks]) {
                if (t.moduleId && !next[t.moduleId]) {
                    next = {
                        ...next,
                        [t.moduleId]: {
                            id: t.moduleId,
                            label: (t.modulePath ?? [t.moduleName]).join(" / "),
                            project: t.projectName || "No project",
                        },
                    };
                }
            }
            return next;
        });
    }, [tasks, initialTasks]);
    // Project options: projects of the employee's own tasks (accumulated like the modules)
    const [knownProjects, setKnownProjects] = useState([]);
    useEffect(() => {
        setKnownProjects((prev) => {
            const names = new Set(prev);
            [...initialTasks, ...tasks].forEach((t) => t.projectName && names.add(t.projectName));
            return names.size === prev.length ? prev : [...names].sort((a, b) => a.localeCompare(b));
        });
    }, [tasks, initialTasks]);

    const moduleGroups = useMemo(() => {
        const g = {};
        Object.values(knownModules)
            .filter((m) => !filterProject || m.project === filterProject)
            .forEach((m) => (g[m.project] ??= []).push(m));
        return Object.entries(g)
            .sort(([a], [b]) => a.localeCompare(b))
            .map(([project, mods]) => [project, mods.sort((a, b) => a.label.localeCompare(b.label))]);
    }, [knownModules, filterProject]);

    function clearFilter(key) {
        if (key === "priority") setFilterPriority([]);
        if (key === "status") setFilterStatus([]);
        if (key === "search") {
            setSearch("");
            setDebouncedSearch("");
        }
    }

    function clearAllFilters() {
        setSearch("");
        setDebouncedSearch("");
        setFilterPriority([]);
        setFilterStatus([]);
        setFilterModule("");
        setFilterProject("");
    }

    const activeFilters = [
        search && { key: "search", label: `"${search}"` },
        ...filterPriority.map((v) => ({
            key: `priority-${v}`,
            label: `Priority: ${v}`,
            remove: () => setFilterPriority((p) => p.filter((x) => x !== v)),
        })),
        ...filterStatus.map((v) => ({
            key: `status-${v}`,
            label: `Status: ${v}`,
            remove: () => setFilterStatus((p) => p.filter((x) => x !== v)),
        })),
    ].filter(Boolean);

    const hasFilters = activeFilters.length > 0;

    const grouped = useMemo(() => {
        const g = { today: [], upcoming: [], past: [] };
        tasks.forEach((t) => g[bucketOf(t)].push(t));
        return g;
    }, [tasks]);

    // Default view = ALL tasks; the other tabs narrow it to one bucket.
    const [activeTab, setActiveTab] = useState("all");
    const activeList = activeTab === "all" ? tasks : grouped[activeTab];
    const [taskPage, setTaskPage] = useState(1);
    const taskPageSize = 9;

    useEffect(() => {
        setTaskPage(1);
    }, [activeTab, search, filterPriority, filterStatus, filterModule, filterProject]);

    const taskTotalPages = Math.max(1, Math.ceil(activeList.length / taskPageSize));
    useEffect(() => {
        if (taskPage > taskTotalPages) setTaskPage(taskTotalPages);
    }, [taskPage, taskTotalPages]);

    const paginatedTasks = activeList.slice((taskPage - 1) * taskPageSize, taskPage * taskPageSize);

    return (
        <section className="space-y-3">
            <div className="bg-surface border border-border rounded-2xl shadow-sm px-4 py-3">
                <div className="flex flex-wrap items-center gap-2">
                    <div className="mr-auto">
                        <h2 className="text-base font-semibold text-text-primary font-display leading-tight">
                            My Tasks
                            <span className="ml-2 text-xs font-normal text-text-muted">
                                {tasks.length} task{tasks.length !== 1 ? "s" : ""} assigned to you
                            </span>
                        </h2>
                    </div>

                    {knownProjects.length > 0 && (
                        <div className="flex items-center gap-2 bg-surface border border-border rounded-xl px-3 py-2 focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20 transition-all">
                            <FolderOpen size={14} className="text-text-muted shrink-0" />
                            <select
                                id="my-tasks-project"
                                aria-label="Filter by project"
                                value={filterProject}
                                onChange={(e) => {
                                    const next = e.target.value;
                                    setFilterProject(next);
                                    // a module from another project no longer applies
                                    if (filterModule && next && knownModules[filterModule]?.project !== next) {
                                        setFilterModule("");
                                    }
                                }}
                                className="border-none bg-transparent outline-none text-sm text-text-primary max-w-[180px]"
                            >
                                <option value="">All Projects</option>
                                {knownProjects.map((n) => (
                                    <option key={n} value={n}>
                                        {n}
                                    </option>
                                ))}
                            </select>
                        </div>
                    )}

                    {moduleGroups.length > 0 && (
                        <div className="flex items-center gap-2 bg-surface border border-border rounded-xl px-3 py-2 focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20 transition-all">
                            <FolderTree size={14} className="text-text-muted shrink-0" />
                            <select
                                id="my-tasks-module"
                                aria-label="Filter by module"
                                value={filterModule}
                                onChange={(e) => setFilterModule(e.target.value)}
                                className="border-none bg-transparent outline-none text-sm text-text-primary max-w-[220px]"
                            >
                                <option value="">All Modules</option>
                                {moduleGroups.map(([project, mods]) => (
                                    <optgroup key={project} label={project}>
                                        {mods.map((m) => (
                                            <option key={m.id} value={m.id}>
                                                {m.label}
                                            </option>
                                        ))}
                                    </optgroup>
                                ))}
                            </select>
                        </div>
                    )}

                    <div className="flex items-center gap-2 bg-surface border border-border rounded-xl px-3 py-2 focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20 transition-all min-w-[200px]">
                        <Search size={14} className="text-text-muted shrink-0" />
                        <input
                            type="text"
                            placeholder="Search tasks…"
                            value={search}
                            onChange={(e) => handleSearch(e.target.value)}
                            className="border-none bg-transparent outline-none w-full text-sm text-text-primary placeholder:text-text-muted"
                        />
                        {search && (
                            <button
                                type="button"
                                onClick={() => clearFilter("search")}
                                className="text-text-muted hover:text-danger transition-colors"
                            >
                                <X size={12} />
                            </button>
                        )}
                    </div>
                </div>

                {(search || filterModule || filterProject) && (
                    <div className="mt-2 flex flex-wrap items-center gap-1.5">
                        {search && (
                            <FilterChip
                                label={`"${search}"`}
                                onRemove={() => {
                                    setSearch("");
                                    setDebouncedSearch("");
                                }}
                            />
                        )}
                        {filterProject && (
                            <FilterChip
                                label={`Project: ${filterProject}`}
                                onRemove={() => {
                                    setFilterProject("");
                                }}
                            />
                        )}
                        {filterModule && (
                            <FilterChip
                                label={`Module: ${knownModules[filterModule]?.label ?? "selected"}`}
                                onRemove={() => setFilterModule("")}
                            />
                        )}
                    </div>
                )}
            </div>

            {/* ── Status + Priority strips ─────────────────────────────────── */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div className="flex gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none]">
                    <span className="text-[11px] font-medium text-text-muted self-center shrink-0">
                        Status
                    </span>
                    <button
                        type="button"
                        onClick={() => setFilterStatus([])}
                        className={`inline-flex items-center gap-1.5 whitespace-nowrap px-3 py-1.5 rounded-xl border text-xs font-semibold transition-all shrink-0 ${filterStatus.length === 0 ? "bg-text-primary text-surface border-text-primary" : "bg-surface border-border text-text-secondary hover:bg-border/40"}`}
                    >
                        All
                    </button>
                    {Object.entries(STATUS_META).map(([status, { cls, Icon }]) => {
                        const active = filterStatus.length === 1 && filterStatus[0] === status;
                        return (
                            <button
                                key={status}
                                type="button"
                                onClick={() => setFilterStatus(active ? [] : [status])}
                                className={`inline-flex items-center gap-1.5 whitespace-nowrap px-3 py-1.5 rounded-xl border text-xs font-semibold transition-all shrink-0 ${active ? `${cls} border-current` : "bg-surface border-border text-text-secondary hover:bg-border/40"}`}
                            >
                                <Icon size={12} />
                                {status}
                            </button>
                        );
                    })}
                </div>
                <div className="flex gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none]">
                    <span className="text-[11px] font-medium text-text-muted self-center shrink-0">
                        Priority
                    </span>
                    <button
                        type="button"
                        onClick={() => setFilterPriority([])}
                        className={`inline-flex items-center gap-1.5 whitespace-nowrap px-3 py-1.5 rounded-xl border text-xs font-semibold transition-all shrink-0 ${filterPriority.length === 0 ? "bg-text-primary text-surface border-text-primary" : "bg-surface border-border text-text-secondary hover:bg-border/40"}`}
                    >
                        All
                    </button>
                    {["High", "Medium", "Low"].map((p) => {
                        const active = filterPriority.length === 1 && filterPriority[0] === p;
                        return (
                            <button
                                key={p}
                                type="button"
                                onClick={() => setFilterPriority(active ? [] : [p])}
                                className={`inline-flex items-center gap-1.5 whitespace-nowrap px-3 py-1.5 rounded-xl border text-xs font-semibold transition-all shrink-0 ${active ? `${PRIORITY_CLS[p]}` : "bg-surface border-border text-text-secondary hover:bg-border/40"}`}
                            >
                                <Flag size={11} />
                                {p}
                            </button>
                        );
                    })}
                </div>
            </div>

            {/* ── Tabs + Pagination in one row ────────────────────────────── */}
            <div className="flex flex-wrap items-center gap-2">
                <TaskTabs
                    activeTab={activeTab}
                    onChange={setActiveTab}
                    counts={{
                        all: tasks.length,
                        ...Object.fromEntries(
                            Object.entries(grouped).map(([k, v]) => [k, v.length])
                        ),
                    }}
                />
                {!isFetching && activeList.length > taskPageSize && (
                    <div className="ml-auto">
                        <Pagination
                            page={taskPage}
                            totalItems={activeList.length}
                            pageSize={taskPageSize}
                            onPageChange={setTaskPage}
                        />
                    </div>
                )}
            </div>

            {isFetching && (
                <div className="flex items-center gap-2 py-4 text-sm text-text-muted">
                    <Loader2 size={14} className="animate-spin" />
                    Loading tasks…
                </div>
            )}

            {!isFetching && activeList.length > 0 && (
                <div className="grid gap-3 grid-cols-1 md:grid-cols-2 xl:grid-cols-3">
                    {paginatedTasks.map((t) => (
                        <TaskCard key={t._id} task={t} onStatus={setStatusModalTask} />
                    ))}
                </div>
            )}

            {!isFetching && activeList.length === 0 && (
                <div className="bg-surface border border-border rounded-2xl shadow-sm py-14 text-center">
                    <ClipboardX size={36} className="text-text-muted opacity-30 mx-auto mb-3" />
                    <p className="text-sm text-text-muted">
                        {hasFilters
                            ? "No tasks match the current filters."
                            : tasks.length === 0
                              ? "No tasks assigned to you yet."
                              : BUCKET_META[activeTab].empty}
                    </p>
                    {hasFilters && (
                        <button
                            onClick={clearAllFilters}
                            className="mt-2 text-xs text-primary hover:underline"
                        >
                            Clear filters
                        </button>
                    )}
                </div>
            )}
        </section>
    );
}
