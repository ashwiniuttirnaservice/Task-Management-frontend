"use client";

import { useState, useMemo, useRef, useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useUI } from "@/context/UIContext";
import { api } from "@/lib/api";
import { formatDate, isOverdue, initials, todayISO } from "@/lib/helpers";
import {
    Search,
    SlidersHorizontal,
    X,
    AlertTriangle,
    RefreshCw,
    ClipboardX,
    ChevronDown,
    ChevronUp,
    Calendar,
    CalendarClock,
    CalendarX2,
    Loader2,
} from "lucide-react";

const today = todayISO();

function bucket(task) {
    if (task.deadline < today) return "past";
    if (task.deadline === today) return "today";
    return "upcoming";
}

const PRIORITY_CLS = {
    High: "bg-danger-light text-danger border-danger/20",
    Medium: "bg-amber-light text-amber border-amber/20",
    Low: "bg-teal-light text-teal border-teal/20",
};
const STATUS_CLS = {
    Pending: "bg-amber-light text-amber",
    "In Progress": "bg-blue-light text-blue",
    Completed: "bg-teal-light text-teal",
};

const BUCKET_META = {
    today: {
        label: "Today",
        Icon: Calendar,
        header: "text-primary",
        badge: "bg-primary-light text-primary",
        card: "border-l-4 border-l-primary",
    },
    upcoming: {
        label: "Upcoming",
        Icon: CalendarClock,
        header: "text-teal",
        badge: "bg-teal-light text-teal",
        card: "border-l-4 border-l-teal",
    },
    past: {
        label: "Past / Overdue",
        Icon: CalendarX2,
        header: "text-danger",
        badge: "bg-danger-light text-danger",
        card: "border-l-4 border-l-danger",
    },
};
const BUCKET_ORDER = ["today", "upcoming", "past"];

function FilterChip({ label, onRemove }) {
    return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-primary-light text-primary border border-primary/20">
            {label}
            <button
                type="button"
                onClick={onRemove}
                className="hover:text-danger transition-colors"
            >
                <X size={11} />
            </button>
        </span>
    );
}

function TaskCard({ task, bucketKey, onStatus }) {
    const { card } = BUCKET_META[bucketKey];
    const members = (task.assignedMembers || []).filter((m) => m && typeof m === "object");
    const shown = members.slice(0, 3);
    const extra = members.length - shown.length;
    const overdue = isOverdue(task);

    return (
        <div
            className={`bg-surface border border-border rounded-xl p-4 ${card} hover:shadow-sm transition-shadow`}
        >
            <div className="flex items-start justify-between gap-2 mb-2">
                <p className="font-semibold text-sm text-text-primary leading-snug flex-1">
                    {task.title}
                </p>
                <button
                    onClick={() => onStatus(task)}
                    title="Update status"
                    className="w-6 h-6 rounded-lg border border-border bg-surface flex items-center justify-center text-text-muted hover:bg-blue-light hover:text-blue hover:border-blue transition-colors shrink-0"
                >
                    <RefreshCw size={11} />
                </button>
            </div>

            {task.description && (
                <p className="text-xs text-text-muted mb-3 leading-relaxed line-clamp-2">
                    {task.description}
                </p>
            )}

            <div className="flex flex-wrap items-center gap-1.5 mb-3">
                <span
                    className={`text-xs font-semibold px-2 py-0.5 rounded-full border ${PRIORITY_CLS[task.priority] ?? ""}`}
                >
                    {task.priority}
                </span>
                <span
                    className={`text-xs font-semibold px-2 py-0.5 rounded-full ${STATUS_CLS[task.status] ?? ""}`}
                >
                    {task.status}
                </span>
                {task.projectName && (
                    <span className="text-xs px-2 py-0.5 rounded-full bg-border text-text-secondary">
                        {task.projectName}
                    </span>
                )}
            </div>

            <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                    <div className="flex -space-x-1.5">
                        {shown.map((m) => (
                            <span
                                key={m._id}
                                title={m.name}
                                className="w-6 h-6 rounded-full bg-primary-light text-primary flex items-center justify-center text-[0.6rem] font-bold ring-2 ring-surface"
                            >
                                {initials(m.name)}
                            </span>
                        ))}
                        {extra > 0 && (
                            <span className="w-6 h-6 rounded-full bg-border text-text-secondary flex items-center justify-center text-[0.6rem] font-bold ring-2 ring-surface">
                                +{extra}
                            </span>
                        )}
                    </div>
                </div>
                <div
                    className={`flex items-center gap-1 text-xs whitespace-nowrap ${overdue ? "text-danger font-semibold" : "text-text-muted"}`}
                >
                    {overdue && <AlertTriangle size={11} />}
                    <span>{formatDate(task.deadline)}</span>
                    {task.endTime && <span className="opacity-70">{task.endTime}</span>}
                </div>
            </div>
        </div>
    );
}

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
    const [filterPriority, setFilterPriority] = useState("");
    const [filterStatus, setFilterStatus] = useState("");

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
        if (key === "priority") setFilterPriority("");
        if (key === "status") setFilterStatus("");
        if (key === "search") {
            setSearch("");
            setDebouncedSearch("");
        }
    }

    function clearAllFilters() {
        setSearch("");
        setDebouncedSearch("");
        setFilterPriority("");
        setFilterStatus("");
    }

    const activeFilters = [
        search && { key: "search", label: `"${search}"` },
        filterPriority && { key: "priority", label: `Priority: ${filterPriority}` },
        filterStatus && { key: "status", label: `Status: ${filterStatus}` },
    ].filter(Boolean);

    const hasFilters = activeFilters.length > 0;

    const grouped = useMemo(() => {
        const g = { today: [], upcoming: [], past: [] };
        tasks.forEach((t) => g[bucket(t)].push(t));
        return g;
    }, [tasks]);

    const inputCls =
        "w-full rounded-xl border border-border bg-surface text-text-primary text-sm px-3 py-2 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all";

    return (
        <section className="space-y-4">
            <div className="bg-surface border border-border rounded-2xl shadow-sm p-4">
                <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-base font-semibold text-text-primary font-display mr-auto">
                        All My Tasks
                    </h2>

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
                        <div>
                            <label className="block text-xs font-semibold text-text-secondary mb-1">
                                Priority
                            </label>
                            <select
                                className={inputCls}
                                value={filterPriority}
                                onChange={(e) => setFilterPriority(e.target.value)}
                            >
                                <option value="">All Priorities</option>
                                <option value="High">High</option>
                                <option value="Medium">Medium</option>
                                <option value="Low">Low</option>
                            </select>
                        </div>
                        <div>
                            <label className="block text-xs font-semibold text-text-secondary mb-1">
                                Status
                            </label>
                            <select
                                className={inputCls}
                                value={filterStatus}
                                onChange={(e) => setFilterStatus(e.target.value)}
                            >
                                <option value="">All Statuses</option>
                                <option value="Pending">Pending</option>
                                <option value="In Progress">In Progress</option>
                                <option value="Completed">Completed</option>
                            </select>
                        </div>
                    </div>
                )}

                {hasFilters && (
                    <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                        <span className="text-xs text-text-muted">Active:</span>
                        {activeFilters.map((f) => (
                            <FilterChip
                                key={f.key}
                                label={f.label}
                                onRemove={() => clearFilter(f.key)}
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

            {isFetching && (
                <div className="flex items-center justify-center gap-2 py-4 text-sm text-text-muted">
                    <Loader2 size={16} className="animate-spin" />
                    Loading tasks…
                </div>
            )}

            {!isFetching &&
                BUCKET_ORDER.map((key) => {
                    const { label, Icon, header, badge } = BUCKET_META[key];
                    const list = grouped[key];
                    if (!list.length) return null;
                    return (
                        <div
                            key={key}
                            className="bg-surface border border-border rounded-2xl shadow-sm p-4"
                        >
                            <div className="flex items-center gap-2 mb-3">
                                <Icon size={16} className={header} />
                                <h3 className={`text-sm font-semibold ${header}`}>{label}</h3>
                                <span
                                    className={`text-xs font-bold px-2 py-0.5 rounded-full ${badge}`}
                                >
                                    {list.length}
                                </span>
                            </div>
                            <div
                                className={`grid gap-3 ${list.length === 1 ? "grid-cols-1" : "grid-cols-1 md:grid-cols-2 xl:grid-cols-3"}`}
                            >
                                {list.map((t) => (
                                    <TaskCard
                                        key={t._id}
                                        task={t}
                                        bucketKey={key}
                                        onStatus={setStatusModalTask}
                                    />
                                ))}
                            </div>
                        </div>
                    );
                })}

            {!isFetching && !tasks.length && (
                <div className="bg-surface border border-border rounded-2xl shadow-sm py-14 text-center">
                    <ClipboardX size={36} className="text-text-muted opacity-30 mx-auto mb-3" />
                    <p className="text-sm text-text-muted">
                        {hasFilters
                            ? "No tasks match the current filters."
                            : "No tasks assigned to you yet."}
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
