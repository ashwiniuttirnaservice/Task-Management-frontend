"use client";

import { useState, useMemo, useRef, useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useUI } from "@/context/UIContext";
import { api } from "@/lib/api";
import { bucketOf, BUCKET_META, PRIORITY_OPTIONS, STATUS_OPTIONS } from "@/lib/taskTheme";
import MultiSelectFilter from "@/components/MultiSelectFilter";
import TaskCard from "@/components/TaskCard";
import TaskTabs from "@/components/TaskTabs";
import FilterChip from "@/components/FilterChip";
import {
    Search,
    SlidersHorizontal,
    X,
    ClipboardX,
    ChevronDown,
    ChevronUp,
    Loader2,
} from "lucide-react";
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

    const [filtersOpen, setFiltersOpen] = useState(false);
    const [search, setSearch] = useState("");
    const [filterPriority, setFilterPriority] = useState([]); // multi-select
    const [filterStatus, setFilterStatus] = useState([]); // multi-select

    const searchDebounceRef = useRef(null);
    const [debouncedSearch, setDebouncedSearch] = useState("");

    function handleSearch(val) {
        setSearch(val);
        clearTimeout(searchDebounceRef.current);
        searchDebounceRef.current = setTimeout(() => setDebouncedSearch(val), 400);
    }

    const queryKey = [
        "my-tasks",
        { priority: filterPriority, status: filterStatus, search: debouncedSearch },
    ];

    const { data: queryData, isFetching } = useQuery({
        queryKey,
        queryFn: () =>
            api.getTasks({
                priority: filterPriority,
                status: filterStatus,
                search: debouncedSearch,
            }),
        initialData: { tasks: initialTasks },
        staleTime: 0,
    });

    const tasks = queryData?.tasks ?? initialTasks;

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
    }, [activeTab, search, filterPriority, filterStatus]);

    const taskTotalPages = Math.max(1, Math.ceil(activeList.length / taskPageSize));
    useEffect(() => {
        if (taskPage > taskTotalPages) setTaskPage(taskTotalPages);
    }, [taskPage, taskTotalPages]);

    const paginatedTasks = activeList.slice(
        (taskPage - 1) * taskPageSize,
        taskPage * taskPageSize
    );

    return (
        <section className="space-y-4">
            <div className="bg-surface border border-border rounded-2xl shadow-sm p-4">
                <div className="flex flex-wrap items-center gap-2">
                    <div className="mr-auto">
                        <h2 className="text-base font-semibold text-text-primary font-display">
                            My Tasks
                        </h2>
                        <span className="text-xs text-text-muted">
                            {tasks.length} task{tasks.length !== 1 ? "s" : ""} assigned to you
                        </span>
                    </div>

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
                </div>

                {filtersOpen && (
                    <div className="mt-3 pt-3 border-t border-border grid grid-cols-2 gap-3">
                        <MultiSelectFilter
                            label="Priority"
                            options={PRIORITY_OPTIONS}
                            value={filterPriority}
                            onChange={setFilterPriority}
                            placeholder="All Priorities"
                            searchPlaceholder="Search priority…"
                        />
                        <MultiSelectFilter
                            label="Status"
                            options={STATUS_OPTIONS}
                            value={filterStatus}
                            onChange={setFilterStatus}
                            placeholder="All Statuses"
                            searchPlaceholder="Search status…"
                        />
                    </div>
                )}

                {hasFilters && (
                    <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                        <span className="text-xs text-text-muted">Active:</span>
                        {activeFilters.map((f) => (
                            <FilterChip
                                key={f.key}
                                label={f.label}
                                onRemove={f.remove ?? (() => clearFilter(f.key))}
                            />
                        ))}
                        <button
                            onClick={clearAllFilters}
                            className="text-xs text-text-muted hover:text-danger transition-colors underline-offset-2 hover:underline ml-1"
                        >
                            Clear all
                        </button>
                    </div>
                )}
            </div>

            {/* ── All / Today / Upcoming / Past tabs ─────────────────────── */}
            <TaskTabs
                activeTab={activeTab}
                onChange={setActiveTab}
                counts={{
                    all: tasks.length,
                    ...Object.fromEntries(Object.entries(grouped).map(([k, v]) => [k, v.length])),
                }}
            />

            {!isFetching && activeList.length > 0 && (
                <Pagination
                    page={taskPage}
                    totalItems={activeList.length}
                    pageSize={taskPageSize}
                    onPageChange={setTaskPage}
                />
            )}

            {isFetching && (
                <div className="flex items-center justify-center gap-2 py-8 text-sm text-text-muted">
                    <Loader2 size={16} className="animate-spin" />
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
