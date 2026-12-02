"use client";

import { CheckCircle2, Flag, FolderOpen, Pencil, Trash2 } from "lucide-react";
import { initials } from "@/lib/helpers";
import { cardKeyOf, isTaskOverdue, PRIORITY_CLS, STATUS_CLS } from "@/lib/taskTheme";
import ResourceLinks from "@/components/ResourceLinks";
import TaskTimestamps from "@/components/TaskTimestamps";
import TaskCardFrame, { BucketBadge } from "@/components/TaskCardFrame";
import TaskSchedule from "@/components/TaskSchedule";

export default function TaskCard({ task, onStatus, onEdit, onDelete, isAdmin = false }) {
    const bucketKey = cardKeyOf(task); // done | today | upcoming | past(=overdue)
    const overdue = isTaskOverdue(task);
    const done = task.status === "Completed";
    const canManage = typeof onEdit === "function"; // admin view

    // assignedMembers is populated: [{ _id, name, position }]
    const members = (task.assignedMembers || []).filter((m) => m && typeof m === "object");
    const shown = members.slice(0, 3);
    const extra = members.length - shown.length;

    return (
        <TaskCardFrame bucketKey={bucketKey}>
            {/* bucket badge + priority */}
            <div className="flex items-center justify-between gap-2 mb-2">
                <BucketBadge bucketKey={bucketKey} />
                <span
                    className={`inline-flex items-center gap-1 text-[0.68rem] font-semibold px-2 py-0.5 rounded-full border shrink-0 ${PRIORITY_CLS[task.priority] ?? ""}`}
                >
                    <Flag size={10} />
                    {task.priority}
                </span>
            </div>

            {/* title */}
            <p className={`font-semibold text-sm leading-snug mb-1.5 " : "text-text-primary"}`}>
                {task.title}
            </p>

            {task.description && (
                <p className="text-xs text-text-muted mb-3 leading-relaxed line-clamp-2">
                    {task.description}
                </p>
            )}

            {/* status + project */}
            <div className="flex flex-wrap items-center gap-1.5 mb-3">
                <span
                    className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${STATUS_CLS[task.status] ?? ""}`}
                >
                    {task.status}
                </span>
                <span
                    className={`inline-flex items-center gap-1 text-xs px-2.5 py-0.5 rounded-full ${
                        task.projectName
                            ? "bg-border text-text-secondary"
                            : "border border-dashed border-border text-text-muted italic"
                    }`}
                >
                    <FolderOpen size={11} />
                    {task.projectName || "No project"}
                </span>
            </div>

            {/* Start Date / Start Time / Deadline / End Time */}
            <TaskSchedule task={task} bucketKey={bucketKey} overdue={overdue} />

            {/* Attachments (links + uploaded files) */}
            <ResourceLinks resources={task.resources} />

            {/* assignees (admin view only) */}
            {canManage && (
                <div className="flex items-center gap-1.5 min-w-0 mb-3">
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
                    {members.length === 1 && (
                        <span className="text-xs text-text-secondary truncate">
                            {members[0].name}
                        </span>
                    )}
                    {members.length > 1 && (
                        <span className="text-xs text-text-muted">{members.length} members</span>
                    )}
                </div>
            )}

            {/* created / updated + actions */}
            <div className="mt-auto pt-3 flex items-end justify-between gap-2 border-t border-border/60">
                <TaskTimestamps task={task} />
                <div className="flex items-center gap-1 shrink-0">
                    <button
                        onClick={() => onStatus(task)}
                        className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-primary text-white text-xs font-semibold hover:bg-primary-dark transition-colors"
                    >
                        <CheckCircle2 size={12} />
                        {canManage ? "Status" : "Update Status"}
                    </button>
                    {canManage && (
                        <button
                            onClick={() => onEdit(task)}
                            title="Edit"
                            className="w-7 h-7 rounded-lg border border-border bg-surface flex items-center justify-center text-text-muted hover:bg-primary-light hover:text-primary hover:border-primary transition-colors"
                        >
                            <Pencil size={12} />
                        </button>
                    )}
                    {canManage && isAdmin && (
                        <button
                            onClick={() => onDelete(task)}
                            title="Delete"
                            className="w-7 h-7 rounded-lg border border-border bg-surface flex items-center justify-center text-text-muted hover:bg-danger-light hover:text-danger hover:border-danger transition-colors"
                        >
                            <Trash2 size={12} />
                        </button>
                    )}
                </div>
            </div>
        </TaskCardFrame>
    );
}
