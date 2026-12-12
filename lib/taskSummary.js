import { isTaskOverdue } from "@/lib/taskTheme";

// Pure helpers for the module page task summary / filters.
// Overdue is not a status: it is a Pending / In Progress task whose deadline has passed,
// so the Overdue count overlaps with Pending and In progress (same rule as the task cards).

export function summarizeTasks(tasks = []) {
    const s = { total: tasks.length, pending: 0, inProgress: 0, completed: 0, overdue: 0, pct: 0 };
    for (const t of tasks) {
        if (t.status === "Completed") s.completed++;
        else if (t.status === "In Progress") s.inProgress++;
        else s.pending++;
        if (isTaskOverdue(t)) s.overdue++;
    }
    s.pct = s.total ? Math.round((s.completed / s.total) * 100) : 0;
    return s;
}

// Status filter keys used by the summary chips: all | pending | inProgress | completed | overdue
export const STATUS_FILTERS = ["all", "pending", "inProgress", "completed", "overdue"];

export function matchesStatusFilter(task, filter) {
    switch (filter) {
        case "pending":
            return task.status === "Pending";
        case "inProgress":
            return task.status === "In Progress";
        case "completed":
            return task.status === "Completed";
        case "overdue":
            return isTaskOverdue(task);
        default:
            return true;
    }
}

// Members who appear in the given tasks, sorted by name: [{ _id, name }]
export function assigneesOf(tasks = []) {
    const map = new Map();
    for (const t of tasks)
        for (const m of t.assignedMembers ?? [])
            if (m && typeof m === "object" && m._id) map.set(m._id, { _id: m._id, name: m.name });
    return [...map.values()].sort((a, b) => a.name.localeCompare(b.name));
}

export function matchesAssignee(task, assigneeId) {
    if (!assigneeId) return true;
    return (task.assignedMembers ?? []).some((m) => m && typeof m === "object" && m._id === assigneeId);
}
