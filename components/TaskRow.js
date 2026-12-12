"use client";

import { useTransition } from "react";
import { CheckCircle2, Flag, Pencil, Trash2 } from "lucide-react";
import { formatDate } from "@/lib/helpers";
import { cardKeyOf, isTaskOverdue, PRIORITY_CLS, STATUS_META, getTheme } from "@/lib/taskTheme";
import { updateTaskStatus } from "@/actions/taskActions";
import { BucketBadge } from "@/components/TaskCardFrame";

// Compact one-row version of TaskCard (same data, same handlers) for the "List" layout.
export default function TaskRow({ task, onStatus, onEdit, onDelete, onChanged, isAdmin = false }) {
    const bucketKey = cardKeyOf(task);
    const overdue = isTaskOverdue(task);
    const done = task.status === "Completed";
    const canManage = typeof onEdit === "function"; // admin view
    const t = getTheme(bucketKey);
    const [isPending, startTransition] = useTransition();

    function toggleComplete() {
        const next = done ? "Pending" : "Completed";
        startTransition(async () => {
            await updateTaskStatus(task._id, next);
            onChanged?.();
        });
    }

    const members = (task.assignedMembers || []).filter((m) => m && typeof m === "object");
    const names = members.map((m) => m.name).join(", ");
    const where = [task.projectName, ...(task.modulePath ?? (task.moduleName ? [task.moduleName] : []))]
        .filter(Boolean)
        .join(" › ");
    const sm = STATUS_META[task.status];
    const StatusIcon = sm?.Icon;

    return (
        <div
            data-testid="task-row"
            data-title={task.title}
            className="group flex flex-wrap items-center gap-x-3 gap-y-2 bg-surface border border-border rounded-xl pl-3 pr-3 py-2.5 hover:shadow-md transition-shadow"
            style={{ borderLeft: `4px solid ${t.c1}` }}
        >
            <button
                type="button"
                onClick={toggleComplete}
                disabled={isPending}
                title={done ? "Mark incomplete" : "Mark complete"}
                className={`w-4 h-4 shrink-0 rounded-full border-2 flex items-center justify-center transition-all ${
                    done ? "border-transparent bg-green-500" : "border-border hover:border-green-500"
                } ${isPending ? "opacity-50" : ""}`}
            >
                {done && <CheckCircle2 size={10} className="text-white" />}
            </button>

            <div className="min-w-0 flex-1 basis-[12rem]">
                <p
                    data-testid="row-title"
                    title={task.title}
                    className={`text-sm font-bold leading-snug truncate ${done ? "line-through text-text-muted" : "text-text-primary"}`}
                >
                    {task.title}
                </p>
                {where && (
                    <p data-testid="row-path" title={where} className="text-[11px] text-text-muted truncate">
                        {where}
                    </p>
                )}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
                <BucketBadge bucketKey={bucketKey} />
                <span
                    data-testid="row-priority"
                    className={`inline-flex items-center gap-1 text-[0.68rem] font-semibold px-2 py-0.5 rounded-full border ${PRIORITY_CLS[task.priority] ?? ""}`}
                >
                    <Flag size={10} />
                    {task.priority}
                </span>
                {!done && (
                    <span
                        data-testid="row-status"
                        className={`inline-flex items-center gap-1 text-[0.68rem] font-semibold px-2 py-0.5 rounded-full ${sm?.cls ?? ""}`}
                    >
                        {StatusIcon && <StatusIcon size={10} />}
                        {task.status}
                    </span>
                )}
            </div>

            {canManage && (
                <p
                    data-testid="row-assignees"
                    title={names}
                    className="text-xs font-medium text-text-primary truncate max-w-[10rem] sm:max-w-[12rem]"
                >
                    {names || <span className="italic text-text-muted font-normal">No assignees</span>}
                </p>
            )}

            <p
                data-testid="row-deadline"
                className="text-xs font-semibold whitespace-nowrap"
                style={overdue ? { color: "#dc2626" } : undefined}
            >
                <span className="text-text-muted font-medium">Due </span>
                {task.deadline ? formatDate(task.deadline) : "—"}
            </p>

            <div className="flex items-center gap-1 shrink-0 ml-auto">
                <button
                    type="button"
                    onClick={() => onStatus(task)}
                    className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-primary text-white text-xs font-semibold hover:bg-primary-dark transition-colors"
                >
                    <CheckCircle2 size={12} />
                    {canManage ? "Status" : "Update Status"}
                </button>
                {canManage && (
                    <button
                        type="button"
                        onClick={() => onEdit(task)}
                        title="Edit"
                        className="w-7 h-7 rounded-lg border border-border bg-surface flex items-center justify-center text-text-muted hover:bg-primary-light hover:text-primary hover:border-primary transition-all"
                    >
                        <Pencil size={12} />
                    </button>
                )}
                {canManage && isAdmin && (
                    <button
                        type="button"
                        onClick={() => onDelete(task)}
                        title="Delete"
                        className="w-7 h-7 rounded-lg border border-border bg-surface flex items-center justify-center text-text-muted hover:bg-danger-light hover:text-danger hover:border-danger transition-all"
                    >
                        <Trash2 size={12} />
                    </button>
                )}
            </div>
        </div>
    );
}
