"use client";

import { summarizeTasks } from "@/lib/taskSummary";

// Chip colours reuse the app's status palette (STATUS_META) and the Overdue red.
// `filter` is the status filter the chip applies ("Total" = no status filter).
const CHIPS = [
    { key: "total", filter: "all", label: "Total", cls: "bg-border/60 text-text-primary" },
    { key: "pending", filter: "pending", label: "Pending", cls: "bg-amber-light text-amber" },
    { key: "inProgress", filter: "inProgress", label: "In progress", cls: "bg-blue-light text-blue" },
    { key: "completed", filter: "completed", label: "Completed", cls: "bg-teal-light text-teal" },
    { key: "overdue", filter: "overdue", label: "Overdue", cls: "bg-danger-light text-danger" },
];

// Summary strip above the task list: counts + completed progress bar.
// Presentational: `tasks` is the list the counts come from, `label` names the scope.
// With `onFilter`, the chips are buttons (aria-pressed = `activeFilter`) that pick a status filter.
export default function ModuleTaskSummary({ tasks, label, loading = false, activeFilter = "all", onFilter }) {
    if (loading) {
        return (
            <div
                data-testid="task-summary-skeleton"
                aria-hidden="true"
                className="h-[52px] rounded-2xl border border-border bg-surface animate-pulse"
            />
        );
    }
    const s = summarizeTasks(tasks);

    if (s.total === 0) {
        return (
            <p
                data-testid="task-summary-empty"
                className="text-xs text-text-muted"
            >
                No tasks yet
            </p>
        );
    }

    return (
        <div
            role="group"
            aria-label={`Task summary for ${label}`}
            data-testid="task-summary"
            className="bg-surface border border-border rounded-2xl shadow-sm px-4 py-2.5 flex flex-wrap items-center gap-x-4 gap-y-2"
        >
            <div className="flex flex-wrap items-center gap-1.5">
                {CHIPS.map((c) => {
                    const common = {
                        "data-testid": `summary-${c.key}`,
                        "data-count": s[c.key],
                        className: `inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold ${c.cls}`,
                    };
                    const inner = (
                        <>
                            {c.label}
                            <span className="font-bold">{s[c.key]}</span>
                        </>
                    );
                    if (!onFilter) return <span key={c.key} {...common}>{inner}</span>;
                    const active = activeFilter === c.filter;
                    return (
                        <button
                            key={c.key}
                            type="button"
                            {...common}
                            aria-pressed={active}
                            onClick={() => onFilter(c.filter)}
                            className={`${common.className} min-h-[36px] sm:min-h-[32px] border-2 transition-all hover:brightness-95 ${
                                active ? "border-current shadow-sm" : "border-transparent"
                            }`}
                        >
                            {inner}
                        </button>
                    );
                })}
            </div>
            <div className="flex items-center gap-2 min-w-[8rem] flex-1">
                <div
                    role="progressbar"
                    aria-label="Completed tasks"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={s.pct}
                    data-testid="summary-progress"
                    className="h-2 flex-1 rounded-full bg-border overflow-hidden"
                >
                    <div
                        data-testid="summary-progress-fill"
                        className="h-full rounded-full bg-teal"
                        style={{ width: `${s.pct}%` }}
                    />
                </div>
                <span className="text-xs font-semibold text-text-secondary whitespace-nowrap">
                    {s.pct}% completed
                </span>
            </div>
        </div>
    );
}
