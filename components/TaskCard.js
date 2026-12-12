"use client";

import { useState, useTransition } from "react";
import NextLink from "next/link";
import {
    CheckCircle2,
    Flag,
    FolderOpen,
    FolderTree,
    Pencil,
    Trash2,
    Users,
    Paperclip,
    Link,
    GitBranch,
    FileText,
    CloudUpload,
    Palette,
    Box,
    Image as ImageIcon,
    Video,
    FileSpreadsheet,
} from "lucide-react";
import { initials } from "@/lib/helpers";
import { formatSize } from "@/lib/resourceUtils";
import { cardKeyOf, isTaskOverdue, PRIORITY_CLS, STATUS_META, getTheme } from "@/lib/taskTheme";
import { updateTaskStatus } from "@/actions/taskActions";
import Modal from "@/components/Modal";
import TaskTimestamps from "@/components/TaskTimestamps";
import TaskCardFrame, { BucketBadge } from "@/components/TaskCardFrame";
import TaskSchedule from "@/components/TaskSchedule";

const TYPE_ICONS = {
    repository: GitBranch,
    document: FileText,
    deployment: CloudUpload,
    design: Palette,
    reference: Link,
    image: ImageIcon,
    pdf: FileText,
    video: Video,
    excel: FileSpreadsheet,
    link: Link,
    other: Box,
};

export default function TaskCard({ task, onStatus, onEdit, onDelete, onChanged, isAdmin = false }) {
    const bucketKey = cardKeyOf(task); // done | today | upcoming | past(=overdue)
    const overdue = isTaskOverdue(task);
    const done = task.status === "Completed";
    const canManage = typeof onEdit === "function"; // admin view
    const t = getTheme(bucketKey);

    const [showMembers, setShowMembers] = useState(false);
    const [showResources, setShowResources] = useState(false);
    const [isPending, startTransition] = useTransition();

    function toggleComplete() {
        const next = done ? "Pending" : "Completed";
        startTransition(async () => {
            await updateTaskStatus(task._id, next);
            onChanged?.(); // lets the host page refetch lists / counts
        });
    }

    // assignedMembers is populated: [{ _id, name, position }]
    const members = (task.assignedMembers || []).filter((m) => m && typeof m === "object");
    const shown = members.slice(0, 3);
    const extra = members.length - shown.length;
    const resources = (task.resources ?? []).filter((r) => r?.url);

    return (
        <TaskCardFrame bucketKey={bucketKey}>
            {/* Row 1: bucket + priority + status — all state signals together */}
            <div className="flex flex-wrap items-center gap-1.5 mb-2">
                <BucketBadge bucketKey={bucketKey} />
                <span
                    className={`inline-flex items-center gap-1 text-[0.68rem] font-semibold px-2 py-0.5 rounded-full border shrink-0 ${PRIORITY_CLS[task.priority] ?? ""}`}
                >
                    <Flag size={10} />
                    {task.priority}
                </span>
                {!done &&
                    (() => {
                        const sm = STATUS_META[task.status];
                        const StatusIcon = sm?.Icon;
                        return (
                            <span
                                className={`inline-flex items-center gap-1 text-[0.68rem] font-semibold px-2 py-0.5 rounded-full ${sm?.cls ?? ""}`}
                            >
                                {StatusIcon && <StatusIcon size={10} />}
                                {task.status}
                            </span>
                        );
                    })()}
            </div>

            {/* Row 2: title + description */}
            <div className="flex items-start gap-2 mb-1">
                <button
                    onClick={toggleComplete}
                    disabled={isPending}
                    title={done ? "Mark incomplete" : "Mark complete"}
                    className={`mt-0.5 w-4 h-4 shrink-0 rounded-full border-2 flex items-center justify-center transition-all ${
                        done
                            ? "border-transparent bg-green-500"
                            : "border-border hover:border-green-500"
                    } ${isPending ? "opacity-50" : ""}`}
                >
                    {done && <CheckCircle2 size={10} className="text-white" />}
                </button>
                <p
                    className={`font-bold text-base leading-snug ${done ? "line-through text-text-muted" : "text-text-primary"}`}
                >
                    {task.title}
                </p>
            </div>
            {task.description && (
                <p className="text-xs text-text-secondary mb-3 leading-relaxed line-clamp-2">
                    {task.description}
                </p>
            )}

            {/* Row 3: project badge + module chip */}
            <div className="mb-3 flex flex-wrap items-center gap-1.5">
                {task.projectName ? (
                    (() => {
                        const badge = (
                            <>
                                <FolderOpen size={11} />
                                {task.projectName}
                            </>
                        );
                        const cls = "inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-0.5 rounded-full";
                        return task.projectId ? (
                            <NextLink
                                href={`/projects/${task.projectId}`}
                                data-testid="task-project-link"
                                title="Open project"
                                className={`${cls} hover:opacity-80`}
                                style={{ background: t.tint, color: t.c1 }}
                            >
                                {badge}
                            </NextLink>
                        ) : (
                            <span className={cls} style={{ background: t.tint, color: t.c1 }}>
                                {badge}
                            </span>
                        );
                    })()
                ) : (
                    <span className="inline-flex items-center gap-1 text-xs px-2.5 py-0.5 rounded-full border border-dashed border-border text-text-muted italic">
                        <FolderOpen size={11} />
                        No project
                    </span>
                )}
                {task.moduleName && (
                    <span
                        data-testid="module-chip"
                        title={[task.projectName, ...(task.modulePath ?? [])]
                            .filter(Boolean)
                            .join(" › ")}
                        className="inline-flex items-center gap-1 text-xs font-medium px-2.5 py-0.5 rounded-full border border-border bg-surface text-text-secondary max-w-full"
                    >
                        <FolderTree size={11} className="shrink-0" />
                        <span className="truncate">{task.moduleName}</span>
                    </span>
                )}
            </div>

            {/* Row 4: schedule box */}
            <TaskSchedule task={task} bucketKey={bucketKey} overdue={overdue} />

            {/* Row 5: assignees trigger (admin view only) */}
            {canManage && (
                <div className="flex items-center gap-2 mb-3 min-w-0">
                    {members.length > 0 ? (
                        <>
                            <div className="flex -space-x-1.5 shrink-0">
                                {shown.map((m) => (
                                    <span
                                        key={m._id}
                                        title={m.name}
                                        className="w-6 h-6 rounded-full flex items-center justify-center text-[0.5rem] font-bold text-white border-2 border-surface"
                                        style={{ background: t.c1 }}
                                    >
                                        {initials(m.name)}
                                    </span>
                                ))}
                                {extra > 0 && (
                                    <span className="w-6 h-6 rounded-full bg-border text-text-secondary flex items-center justify-center text-[0.5rem] font-bold border-2 border-surface">
                                        +{extra}
                                    </span>
                                )}
                            </div>
                            <span className="text-xs font-medium text-text-primary truncate">
                                {members
                                    .slice(0, 2)
                                    .map((m) => m.name)
                                    .join(", ")}
                                {members.length > 2 && (
                                    <button
                                        onClick={() => setShowMembers(true)}
                                        className="ml-1 font-semibold hover:underline"
                                        style={{ color: t.c1 }}
                                    >
                                        +{members.length - 2} more
                                    </button>
                                )}
                            </span>
                        </>
                    ) : (
                        <span className="text-xs text-text-muted italic">No assignees</span>
                    )}
                </div>
            )}

            {/* Row 6: resources trigger */}
            <div className="mb-3">
                {resources.length === 0 ? (
                    <span className="text-xs text-text-muted italic">No attachments</span>
                ) : (
                    <button
                        type="button"
                        onClick={() => setShowResources(true)}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-lg transition-colors"
                        style={{ background: t.tint, color: t.c1 }}
                    >
                        <Paperclip size={11} />
                        View {resources.length} attachment{resources.length !== 1 ? "s" : ""}
                    </button>
                )}
            </div>

            {/* Footer: timestamps (hover) + actions */}
            <div className="mt-auto pt-3 flex items-end justify-between gap-2 border-t border-border/60">
                <div className="opacity-0 group-hover:opacity-100 transition-opacity">
                    <TaskTimestamps task={task} />
                </div>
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
                            className="w-7 h-7 rounded-lg border border-border bg-surface flex items-center justify-center text-text-muted opacity-0 group-hover:opacity-100 hover:bg-primary-light hover:text-primary hover:border-primary transition-all"
                        >
                            <Pencil size={12} />
                        </button>
                    )}
                    {canManage && isAdmin && (
                        <button
                            onClick={() => onDelete(task)}
                            title="Delete"
                            className="w-7 h-7 rounded-lg border border-border bg-surface flex items-center justify-center text-text-muted opacity-0 group-hover:opacity-100 hover:bg-danger-light hover:text-danger hover:border-danger transition-all"
                        >
                            <Trash2 size={12} />
                        </button>
                    )}
                </div>
            </div>
            {/* Members modal */}
            <Modal isOpen={showMembers} onClose={() => setShowMembers(false)} size="sm">
                <Modal.Header
                    title={`${task.title} — Assignees`}
                    subtitle={`${members.length} member${members.length !== 1 ? "s" : ""} assigned`}
                    icon={Users}
                    headerColor={t.c1}
                    onClose={() => setShowMembers(false)}
                />
                <Modal.Body>
                    <ul className="space-y-2">
                        {members.map((m) => (
                            <li
                                key={m._id}
                                className="flex items-center gap-3 px-3 py-2.5 rounded-xl border border-border bg-surface"
                            >
                                <span
                                    className="w-8 h-8 rounded-xl flex items-center justify-center text-xs font-bold text-white shrink-0"
                                    style={{ background: t.c1 }}
                                >
                                    {initials(m.name)}
                                </span>
                                <div className="min-w-0 flex-1">
                                    <p className="text-sm font-medium text-text-primary truncate">
                                        {m.name}
                                    </p>
                                    {m.position && (
                                        <p className="text-xs text-text-muted truncate">
                                            {m.position}
                                        </p>
                                    )}
                                </div>
                            </li>
                        ))}
                    </ul>
                </Modal.Body>
            </Modal>

            {/* Resources modal */}
            <Modal isOpen={showResources} onClose={() => setShowResources(false)} size="sm">
                <Modal.Header
                    title={`${task.title} — Attachments`}
                    subtitle={`${resources.length} attachment${resources.length !== 1 ? "s" : ""}`}
                    icon={Paperclip}
                    headerColor={t.c1}
                    onClose={() => setShowResources(false)}
                />
                <Modal.Body>
                    <ul className="space-y-2">
                        {resources.map((r) => {
                            const Icon = TYPE_ICONS[r.type] ?? Link;
                            return (
                                <li key={r._id}>
                                    <a
                                        href={r.url}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="flex items-start gap-3 px-3 py-2.5 rounded-xl border border-border bg-surface hover:border-primary hover:bg-primary-light transition-colors group/res"
                                    >
                                        <span
                                            className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0 mt-0.5"
                                            style={{ background: t.tint, color: t.c1 }}
                                        >
                                            <Icon size={13} />
                                        </span>
                                        <div className="min-w-0 flex-1">
                                            <p className="text-sm font-medium text-text-primary truncate group-hover/res:text-primary transition-colors">
                                                {r.title || r.fileName || r.url}
                                            </p>
                                            <div className="flex items-center gap-2 mt-0.5">
                                                {r.type && (
                                                    <span className="text-[0.65rem] text-text-muted capitalize">
                                                        {r.type}
                                                    </span>
                                                )}
                                                {r.category && (
                                                    <span className="text-[0.65rem] text-text-muted">
                                                        · {r.category}
                                                    </span>
                                                )}
                                                {r.source === "upload" && r.size > 0 && (
                                                    <span className="text-[0.65rem] text-text-muted">
                                                        · {formatSize(r.size)}
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                    </a>
                                </li>
                            );
                        })}
                    </ul>
                </Modal.Body>
            </Modal>
        </TaskCardFrame>
    );
}
