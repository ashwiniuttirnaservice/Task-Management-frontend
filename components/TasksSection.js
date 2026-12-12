"use client";

import { useState, useMemo, useTransition, useEffect, useRef } from "react";
import { useQuery, useQueries, useQueryClient } from "@tanstack/react-query";
import { useUI } from "@/context/UIContext";
import { useAuth } from "@/context/AuthContext";
import { deleteTask } from "@/actions/taskActions";
import { api } from "@/lib/api";
import { todayISO } from "@/lib/helpers";
import { exportTasksToExcel } from "@/lib/excelExport";
import { confirmDelete } from "@/lib/confirm";
import { bucketOf, BUCKET_META, STATUS_META, PRIORITY_CLS } from "@/lib/taskTheme";
import MultiSelectFilter from "@/components/MultiSelectFilter";
import { moduleTreeQuery } from "@/components/ModuleTree";
import { flattenTree } from "@/lib/moduleTree";
import TaskCard from "@/components/TaskCard";
import TaskTabs from "@/components/TaskTabs";
import FilterChip from "@/components/FilterChip";
import Pagination from "@/components/Pagination";
import {
    Search,
    SlidersHorizontal,
    FileSpreadsheet,
    Flag,
    X,
    ClipboardX,
    ChevronDown,
    ChevronUp,
    Loader2,
} from "lucide-react";

const today = todayISO();

const memberId = (m) => m._id?.toString() ?? m._id;

// ── main component ─────────────────────────────────────────────────────────

export default function TasksSection({
    initialTasks = [],
    initialTeam = [],
    initialProjects = [],
}) {
    const {
        openEditModal,
        setStatusModalTask,
        showToast,
        setTeamForModal,
        setTeamListForModal,
        setProjectListForModal,
        taskModalOpen,
        statusModalTask,
    } = useUI();
    const { isAdmin } = useAuth();
    const [, startTransition] = useTransition();
    const queryClient = useQueryClient();

    // Push modal snapshots once on mount
    useEffect(() => {
        const map = {};
        initialTeam.forEach((m) => {
            map[m.name] = m.projects || [];
        });
        setTeamForModal(map);
        setTeamListForModal(initialTeam);
    }, [initialTeam, setTeamForModal, setTeamListForModal]);

    useEffect(() => {
        setProjectListForModal(initialProjects);
    }, [initialProjects, setProjectListForModal]);

    // Refetch tasks whenever the task modal or status modal closes
    const prevModalOpen = useRef(taskModalOpen);
    const prevStatusTask = useRef(statusModalTask);
    useEffect(() => {
        const taskModalClosed = prevModalOpen.current && !taskModalOpen;
        const statusModalClosed = prevStatusTask.current && !statusModalTask;
        if (taskModalClosed || statusModalClosed) {
            queryClient.invalidateQueries({ queryKey: ["tasks"] });
        }
        prevModalOpen.current = taskModalOpen;
        prevStatusTask.current = statusModalTask;
    }, [taskModalOpen, statusModalTask, queryClient]);

    // ── filters ───────────────────────────────────────────────────────────
    const [filtersOpen, setFiltersOpen] = useState(false);
    const [search, setSearch] = useState("");
    const [filterMembers, setFilterMembers] = useState([]); // multi-select (ids)
    const [filterProjects, setFilterProjects] = useState([]); // multi-select (names)
    const [filterMemberStatus, setFilterMemberStatus] = useState(""); // "" | active | inactive
    const [filterPriority, setFilterPriority] = useState([]); // multi-select
    const [filterStatus, setFilterStatus] = useState([]); // multi-select
    const [filterModule, setFilterModule] = useState(""); // single module id ("" = any); includes submodules

    const eligibleTeam = useMemo(
        () => initialTeam.filter((m) => m.role !== "admin"),
        [initialTeam]
    );

    // member options follow the Active/Inactive filter
    const memberOptions = useMemo(
        () =>
            eligibleTeam
                .filter((m) => {
                    if (filterMemberStatus === "active") return m.isActive !== false;
                    if (filterMemberStatus === "inactive") return m.isActive === false;
                    return true;
                })
                .map((m) => ({ value: memberId(m), label: m.name, sub: m.position })),
        [eligibleTeam, filterMemberStatus]
    );

    const projectOptions = useMemo(
        () => initialProjects.map((p) => ({ value: p.name, label: p.name, sub: p.status })),
        [initialProjects]
    );

    function handleMemberStatus(val) {
        setFilterMemberStatus(val);
        // drop already-picked members that no longer match the chosen status
        if (val) {
            setFilterMembers((prev) =>
                prev.filter((id) => {
                    const m = eligibleTeam.find((t) => memberId(t) === id);
                    if (!m) return false;
                    return val === "active" ? m.isActive !== false : m.isActive === false;
                })
            );
        }
    }

    // Module options: one group per project. Trees load lazily — only once the filter panel has
    // been opened or a module is already selected.
    const loadModules = filtersOpen || !!filterModule;
    const moduleResults = useQueries({
        queries: initialProjects.map((p) => ({
            ...moduleTreeQuery(p._id),
            enabled: loadModules,
        })),
    });
    const moduleResultsKey = moduleResults.map((r) => r.dataUpdatedAt).join(",");
    const moduleGroups = useMemo(
        () =>
            initialProjects
                .map((p, i) => ({
                    project: p,
                    modules: flattenTree(moduleResults[i]?.data ?? []),
                }))
                .filter((g) => g.modules.length > 0),
        // eslint-disable-next-line react-hooks/exhaustive-deps
        [initialProjects, moduleResultsKey]
    );
    // id -> { path, projectName } for chips and for dropping a module when its project is deselected
    const moduleMeta = useMemo(() => {
        const map = {};
        moduleGroups.forEach((g) =>
            g.modules.forEach((m) => {
                map[m._id] = { path: m.path, projectName: g.project.name };
            })
        );
        return map;
    }, [moduleGroups]);
    const visibleModuleGroups = useMemo(
        () =>
            filterProjects.length
                ? moduleGroups.filter((g) => filterProjects.includes(g.project.name))
                : moduleGroups,
        [moduleGroups, filterProjects]
    );

    function handleProjects(next) {
        setFilterProjects(next);
        // a module whose project is no longer selected would silently return nothing
        const meta = moduleMeta[filterModule];
        if (filterModule && next.length && meta && !next.includes(meta.projectName)) {
            setFilterModule("");
        }
    }

    // Debounce search
    const searchDebounceRef = useRef(null);
    const [debouncedSearch, setDebouncedSearch] = useState("");

    function handleSearch(val) {
        setSearch(val);
        clearTimeout(searchDebounceRef.current);
        searchDebounceRef.current = setTimeout(() => setDebouncedSearch(val), 400);
    }

    // ── TanStack Query ────────────────────────────────────────────────────
    const queryKey = [
        "tasks",
        {
            members: filterMembers,
            projects: filterProjects,
            moduleId: filterModule,
            memberStatus: filterMemberStatus,
            priority: filterPriority,
            status: filterStatus,
            search: debouncedSearch,
        },
    ];

    const { data: queryData, isFetching } = useQuery({
        queryKey,
        queryFn: () =>
            api.getTasks({
                members: filterMembers,
                // project names are URI-encoded so a comma inside a name can't split the list
                projects: filterProjects.map(encodeURIComponent),
                moduleId: filterModule, // backend expands to all descendants
                memberStatus: filterMemberStatus,
                priority: filterPriority,
                status: filterStatus,
                search: debouncedSearch,
            }),
        initialData: { tasks: initialTasks },
        staleTime: 0,
    });

    const tasks = queryData?.tasks ?? initialTasks;

    function clearFilter(key) {
        if (key.startsWith("member:")) {
            const id = key.slice("member:".length);
            setFilterMembers((prev) => prev.filter((x) => x !== id));
        } else if (key.startsWith("project:")) {
            const name = key.slice("project:".length);
            setFilterProjects((prev) => prev.filter((x) => x !== name));
        } else if (key === "module") setFilterModule("");
        else if (key === "memberStatus") setFilterMemberStatus("");
        else if (key.startsWith("priority:"))
            setFilterPriority((prev) => prev.filter((x) => x !== key.slice(9)));
        else if (key.startsWith("status:"))
            setFilterStatus((prev) => prev.filter((x) => x !== key.slice(7)));
        else if (key === "search") {
            setSearch("");
            setDebouncedSearch("");
        }
    }

    function clearAllFilters() {
        setSearch("");
        setDebouncedSearch("");
        setFilterMembers([]);
        setFilterProjects([]);
        setFilterModule("");
        setFilterMemberStatus("");
        setFilterPriority([]);
        setFilterStatus([]);
    }

    const memberNameById = useMemo(() => {
        const map = {};
        eligibleTeam.forEach((m) => {
            map[memberId(m)] = m.name;
        });
        return map;
    }, [eligibleTeam]);

    const activeFilters = [
        search && { key: "search", label: `"${search}"` },
        ...filterMembers.map((id) => ({
            key: `member:${id}`,
            label: `Member: ${memberNameById[id] ?? id}`,
        })),
        ...filterProjects.map((name) => ({ key: `project:${name}`, label: `Project: ${name}` })),
        filterModule && {
            key: "module",
            label: `Module: ${moduleMeta[filterModule]?.path ?? "selected module"}`,
        },
        filterMemberStatus && {
            key: "memberStatus",
            label: `Members: ${filterMemberStatus === "active" ? "Active" : "Inactive"}`,
        },
        ...filterPriority.map((v) => ({ key: `priority:${v}`, label: `Priority: ${v}` })),
        ...filterStatus.map((v) => ({ key: `status:${v}`, label: `Status: ${v}` })),
    ].filter(Boolean);

    const hasFilters = activeFilters.length > 0;

    // ── group into buckets ────────────────────────────────────────────────
    const grouped = useMemo(() => {
        const g = { today: [], upcoming: [], past: [] };
        tasks.forEach((t) => g[bucketOf(t)].push(t));
        return g;
    }, [tasks]);

    // Default view = ALL tasks; the other tabs narrow to one bucket.
    const [activeTab, setActiveTab] = useState("all");
    const activeList = activeTab === "all" ? tasks : grouped[activeTab];
    const [taskPage, setTaskPage] = useState(1);
    const taskPageSize = 9;

    useEffect(() => {
        setTaskPage(1);
    }, [
        activeTab,
        search,
        filterMembers,
        filterProjects,
        filterModule,
        filterMemberStatus,
        filterPriority,
        filterStatus,
    ]);

    const taskTotalPages = Math.max(1, Math.ceil(activeList.length / taskPageSize));
    useEffect(() => {
        if (taskPage > taskTotalPages) setTaskPage(taskTotalPages);
    }, [taskPage, taskTotalPages]);

    const paginatedTasks = activeList.slice((taskPage - 1) * taskPageSize, taskPage * taskPageSize);

    // ── actions ───────────────────────────────────────────────────────────
    async function handleDelete(task) {
        const confirmed = await confirmDelete({
            title: "Delete this task?",
            text: `"${task.title}" will be permanently removed.`,
        });
        if (!confirmed) return;
        startTransition(async () => {
            const result = await deleteTask(task._id);
            if (result.error) showToast(result.error, "danger");
            else {
                showToast("Task deleted.", "danger");
                queryClient.invalidateQueries({ queryKey: ["tasks"] });
            }
        });
    }

    function handleExport() {
        if (!tasks.length) {
            showToast("No tasks to export.", "info");
            return;
        }
        exportTasksToExcel(tasks, `Uttirna-TaskPilot_Tasks_${today}.xlsx`, "Tasks");
        showToast("Tasks exported to Excel.");
    }

    const inputCls =
        "w-full rounded-xl border border-border bg-surface text-text-primary text-sm px-3 py-2 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all";
    const selectCls = inputCls;

    return (
        <section className="space-y-3">
            {/* ── top bar ──────────────────────────────────────────────────── */}
            <div className="bg-surface border border-border rounded-2xl shadow-sm px-4 py-3">
                <div className="flex flex-wrap items-center gap-2">
                    <div className="mr-auto">
                        <h2 className="text-base font-semibold text-text-primary font-display leading-tight">
                            All Tasks
                            <span className="ml-2 text-xs font-normal text-text-muted">
                                {tasks.length} task{tasks.length !== 1 ? "s" : ""}
                                {hasFilters ? " matched" : ""}
                            </span>
                        </h2>
                    </div>

                    {/* Search */}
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

                    {/* Filters toggle */}
                    <button
                        onClick={() => setFiltersOpen((o) => !o)}
                        className={`flex items-center gap-1.5 px-3 py-2 rounded-xl border text-sm font-semibold transition-colors ${
                            hasFilters
                                ? "border-primary bg-primary-light text-primary"
                                : "border-border bg-surface text-text-secondary hover:bg-primary-light hover:text-primary hover:border-primary"
                        }`}
                    >
                        <SlidersHorizontal size={14} />
                        Filters
                        {hasFilters && (
                            <span className="w-4 h-4 rounded-full bg-primary text-white text-[0.6rem] flex items-center justify-center font-bold">
                                {activeFilters.length}
                            </span>
                        )}
                        {filtersOpen ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                    </button>

                    <button
                        onClick={handleExport}
                        className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-gradient-to-r from-teal to-teal-500 text-white text-sm font-semibold hover:-translate-y-px transition-all"
                    >
                        <FileSpreadsheet size={14} />
                        <span className="hidden sm:inline">Export</span>
                    </button>
                </div>

                {/* Filter accordion */}
                {filtersOpen && (
                    <div className="mt-2 pt-2 border-t border-border grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                        <MultiSelectFilter
                            label="Team Members"
                            options={memberOptions}
                            value={filterMembers}
                            onChange={setFilterMembers}
                            placeholder="All Members"
                            searchPlaceholder="Search members…"
                            emptyText="No members found."
                            showAvatar
                        />
                        <MultiSelectFilter
                            label="Projects"
                            options={projectOptions}
                            value={filterProjects}
                            onChange={handleProjects}
                            placeholder="All Projects"
                            searchPlaceholder="Search projects…"
                            emptyText="No projects created yet."
                        />
                        <div>
                            <label
                                htmlFor="task-filter-module"
                                className="block text-[11px] font-semibold text-text-secondary uppercase tracking-wide mb-1"
                            >
                                Module
                            </label>
                            <select
                                id="task-filter-module"
                                className={selectCls}
                                value={filterModule}
                                onChange={(e) => setFilterModule(e.target.value)}
                                title="Includes tasks in submodules"
                            >
                                <option value="">
                                    {moduleResults.some((r) => r.isLoading)
                                        ? "Loading modules…"
                                        : visibleModuleGroups.length === 0
                                          ? "No modules yet"
                                          : "All Modules"}
                                </option>
                                {visibleModuleGroups.map((g) => (
                                    <optgroup key={g.project._id} label={g.project.name}>
                                        {g.modules.map((m) => (
                                            <option key={m._id} value={m._id}>
                                                {"\u00A0\u00A0\u00A0".repeat(m.depth) +
                                                    (m.depth ? "↳ " : "") +
                                                    m.name}
                                            </option>
                                        ))}
                                    </optgroup>
                                ))}
                            </select>
                        </div>
                        <div>
                            <label className="block text-[11px] font-semibold text-text-secondary uppercase tracking-wide mb-1">
                                Member Status
                            </label>
                            <select
                                className={selectCls}
                                value={filterMemberStatus}
                                onChange={(e) => handleMemberStatus(e.target.value)}
                            >
                                <option value="">Active + Inactive</option>
                                <option value="active">Active only</option>
                                <option value="inactive">Inactive only</option>
                            </select>
                        </div>
                    </div>
                )}

                {/* Active filter chips */}
                {hasFilters && (
                    <div className="mt-2 flex flex-wrap items-center gap-1.5">
                        {activeFilters.map((f) => (
                            <FilterChip
                                key={f.key}
                                label={f.label}
                                onRemove={() => clearFilter(f.key)}
                            />
                        ))}
                        <button
                            onClick={clearAllFilters}
                            className="text-[11px] text-text-muted hover:text-danger transition-colors underline-offset-2 hover:underline"
                        >
                            Clear all
                        </button>
                    </div>
                )}
            </div>

            {/* ── Quick status + priority strips ──────────────────────────── */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {/* Status strip */}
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
                {/* Priority strip */}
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
                        <TaskCard
                            key={t._id}
                            task={t}
                            onEdit={openEditModal}
                            onStatus={setStatusModalTask}
                            onDelete={handleDelete}
                            isAdmin={isAdmin}
                        />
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
                              ? "No tasks yet. Add your first task to get started."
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
