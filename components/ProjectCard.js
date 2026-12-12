"use client";

import { useState } from "react";
import NextLink from "next/link";
import {
    Pencil,
    Trash2,
    CalendarDays,
    Hash,
    Users,
    FolderTree,
    Paperclip,
    Link,
    ArrowRight,
    ShieldCheck,
    Mail,
} from "lucide-react";
import { formatSize } from "@/lib/resourceUtils";
import TaskTimestamps from "@/components/TaskTimestamps";
import Modal from "@/components/Modal";
import { STATUS_STYLES, TYPE_ICONS } from "@/lib/projectConstants";
import { initials } from "@/lib/helpers";

// Maps status to project design tokens
const THEME = {
    planning: {
        color: "#3b82f6",
        bg: "#eff6ff",
        text: "#1e40af",
        border: "rgba(59,130,246,0.2)",
        box: "rgba(59,130,246,0.07)",
    },
    active: {
        color: "#0d9488",
        bg: "#e6fffa",
        text: "#134e4a",
        border: "rgba(13,148,136,0.2)",
        box: "rgba(13,148,136,0.07)",
    },
    onHold: {
        color: "#f59e0b",
        bg: "#fffbeb",
        text: "#92400e",
        border: "rgba(245,158,11,0.2)",
        box: "rgba(245,158,11,0.07)",
    },
    completed: {
        color: "#64748b",
        bg: "#f5f6fa",
        text: "#334155",
        border: "rgba(100,116,139,0.2)",
        box: "rgba(100,116,139,0.07)",
    },
};

const fmtDate = (d) =>
    d
        ? new Date(d).toLocaleDateString("en-GB", {
              day: "2-digit",
              month: "short",
              year: "numeric",
          })
        : null;

export default function ProjectCard({ project, isAdmin, onEdit, onDelete }) {
    const [showResources, setShowResources] = useState(false);
    const [showMembers, setShowMembers] = useState(false);

    const statusKey = STATUS_STYLES[project.status] ? project.status : "planning";
    const st = STATUS_STYLES[statusKey];
    const t = THEME[statusKey];
    const resources = project.resources ?? [];
    const members = (project.members ?? []).filter(Boolean);

    const startDate = fmtDate(project.startDate);
    const endDate = fmtDate(project.endDate);

    return (
        <div
            className="group relative overflow-hidden flex flex-col rounded-2xl border bg-surface hover:shadow-lg hover:-translate-y-0.5 transition-all"
            style={{ borderColor: t.border }}
        >
            {/* left accent */}
            <div
                className="absolute inset-y-0 left-0 w-1 rounded-l-2xl"
                style={{ background: t.color }}
            />

            <div
                className="pl-5 pr-4 pt-4 pb-4 flex flex-col flex-1"
                style={{ background: `linear-gradient(160deg, ${t.box}, transparent 55%)` }}
            >
                {/* ── Row 1: status + key + hover actions ── */}
                <div className="flex items-center justify-between gap-2 mb-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                        {/* status badge — tinted, aligned with MemberCard style */}
                        <span
                            className="inline-flex items-center gap-1 text-[0.65rem] font-semibold px-2 py-0.5 rounded-full"
                            style={{ background: t.bg, color: t.text }}
                        >
                            <st.Icon size={9} style={{ color: t.color }} />
                            {st.label}
                        </span>
                        {project.key && (
                            <span className="inline-flex items-center gap-0.5 text-[0.65rem] font-semibold px-2 py-0.5 rounded-full bg-border text-text-secondary">
                                <Hash size={9} />
                                {project.key}
                            </span>
                        )}
                    </div>

                    {isAdmin && (
                        <div className="flex gap-1 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
                            <button
                                onClick={() => onEdit(project)}
                                className="w-7 h-7 rounded-lg border border-border bg-surface flex items-center justify-center text-text-muted hover:bg-primary-light hover:text-primary hover:border-primary transition-colors"
                                title="Edit"
                            >
                                <Pencil size={12} />
                            </button>
                            <button
                                onClick={() => onDelete(project)}
                                className="w-7 h-7 rounded-lg border border-border bg-surface flex items-center justify-center text-text-muted hover:bg-danger-light hover:text-danger hover:border-danger transition-colors"
                                title="Delete"
                            >
                                <Trash2 size={12} />
                            </button>
                        </div>
                    )}
                </div>

                {/* ── Row 2: name + description ── */}
                <h3 className="text-sm font-semibold text-text-primary leading-snug mb-1">
                    <NextLink
                        href={`/projects/${project._id}`}
                        className="hover:text-primary hover:underline underline-offset-2"
                        title="Open modules & tasks"
                    >
                        {project.name}
                    </NextLink>
                </h3>
                <p className="text-xs text-text-muted mb-3 leading-relaxed line-clamp-2 min-h-[2rem]">
                    {project.description || <span className="italic">No description</span>}
                </p>

                {/* ── Row 3: compact stat row (dates + counts) ── */}
                <div
                    className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs mb-3 px-2.5 py-2 rounded-xl"
                    style={{ background: t.box }}
                >
                    <span className="flex items-center gap-1">
                        <CalendarDays size={11} style={{ color: t.color }} />
                        <span className="text-text-muted">
                            {startDate ?? "—"}
                            {endDate ? (
                                <>
                                    {" "}
                                    <ArrowRight size={9} className="inline mx-0.5" /> {endDate}
                                </>
                            ) : (
                                " · Ongoing"
                            )}
                        </span>
                    </span>
                    <span className="w-px h-3 bg-border shrink-0" />
                    <span className="flex items-center gap-1">
                        <Users size={11} style={{ color: t.color }} />
                        <span className="font-semibold text-text-primary">{members.length}</span>
                        <span className="text-text-muted">
                            member{members.length !== 1 ? "s" : ""}
                        </span>
                    </span>
                    <span className="w-px h-3 bg-border shrink-0" />
                    <NextLink
                        href={`/projects/${project._id}`}
                        className="flex items-center gap-1 font-semibold text-primary hover:underline underline-offset-2"
                        data-testid="module-count"
                        title="Open the module tree"
                    >
                        <FolderTree size={11} />
                        <span>{project.moduleCount ?? 0}</span>
                        <span>
                            module{project.moduleCount === 1 ? "" : "s"}
                        </span>
                        <ArrowRight size={10} />
                    </NextLink>
                    <span className="w-px h-3 bg-border shrink-0" />
                    <span className="flex items-center gap-1">
                        <Paperclip size={11} style={{ color: t.color }} />
                        <span className="font-semibold text-text-primary">{resources.length}</span>
                        <span className="text-text-muted">
                            resource{resources.length !== 1 ? "s" : ""}
                        </span>
                    </span>
                </div>

                {/* ── Row 4: member avatars ── */}
                {members.length > 0 && (
                    <div className="flex items-center gap-2 mb-3 min-w-0">
                        <div className="flex -space-x-2 shrink-0">
                            {members.slice(0, 6).map((m) => {
                                const name = typeof m === "string" ? "?" : m.name;
                                const id = typeof m === "string" ? m : m._id;
                                return (
                                    <span
                                        key={id}
                                        title={name}
                                        className="w-6 h-6 rounded-full border-2 border-surface flex items-center justify-center text-[0.5rem] font-bold text-white"
                                        style={{ background: t.color }}
                                    >
                                        {initials(name)}
                                    </span>
                                );
                            })}
                            {members.length > 6 && (
                                <span className="w-6 h-6 rounded-full border-2 border-surface flex items-center justify-center text-[0.5rem] font-bold bg-border text-text-secondary">
                                    +{members.length - 6}
                                </span>
                            )}
                        </div>
                        <span className="text-xs text-text-secondary truncate">
                            {members
                                .slice(0, 2)
                                .map((m) => (typeof m === "string" ? "?" : m.name))
                                .join(", ")}
                            {members.length > 2 && (
                                <button
                                    onClick={() => setShowMembers(true)}
                                    className="ml-1 font-semibold hover:underline"
                                    style={{ color: t.color }}
                                >
                                    +{members.length - 2} more
                                </button>
                            )}
                        </span>
                    </div>
                )}

                {/* ── Row 5: resources trigger ── */}
                <div className="mb-3">
                    {resources.length === 0 ? (
                        <span className="text-xs text-text-muted italic">
                            No resources attached
                        </span>
                    ) : (
                        <button
                            type="button"
                            onClick={() => setShowResources(true)}
                            className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-lg transition-colors"
                            style={{ background: t.bg, color: t.text }}
                        >
                            <Paperclip size={11} />
                            View {resources.length} resource{resources.length !== 1 ? "s" : ""}
                        </button>
                    )}
                </div>

                {/* ── Footer: timestamps (hover-reveal) ── */}
                <div className="mt-auto pt-2.5 border-t border-border/50 opacity-0 group-hover:opacity-100 transition-opacity">
                    <TaskTimestamps task={project} />
                </div>
            </div>

            {/* Members modal */}
            <Modal isOpen={showMembers} onClose={() => setShowMembers(false)} size="sm">
                <Modal.Header
                    title={`${project.name} — Members`}
                    subtitle={`${members.length} member${members.length !== 1 ? "s" : ""} assigned`}
                    icon={Users}
                    headerColor={t.color}
                    onClose={() => setShowMembers(false)}
                />
                <Modal.Body>
                    <ul className="space-y-2">
                        {members.map((m) => {
                            const name = typeof m === "string" ? "?" : m.name;
                            const email = typeof m === "string" ? null : m.workingEmail;
                            const role = typeof m === "string" ? null : m.role;
                            const id = typeof m === "string" ? m : m._id;
                            return (
                                <li
                                    key={id}
                                    className="flex items-center gap-3 px-3 py-2.5 rounded-xl border border-border bg-surface"
                                >
                                    <span
                                        className="w-8 h-8 rounded-xl flex items-center justify-center text-xs font-bold text-white shrink-0"
                                        style={{ background: t.color }}
                                    >
                                        {initials(name)}
                                    </span>
                                    <div className="min-w-0 flex-1">
                                        <div className="flex items-center gap-1.5 flex-wrap">
                                            <span className="text-sm font-medium text-text-primary truncate">
                                                {name}
                                            </span>
                                            {role === "admin" && (
                                                <span className="inline-flex items-center gap-0.5 text-[0.6rem] font-semibold px-1.5 py-0.5 rounded-full bg-amber-light text-amber">
                                                    <ShieldCheck size={8} /> Admin
                                                </span>
                                            )}
                                        </div>
                                        {email && (
                                            <div className="flex items-center gap-1 mt-0.5">
                                                <Mail size={10} style={{ color: t.color }} />
                                                <span className="text-xs text-text-muted truncate">
                                                    {email}
                                                </span>
                                            </div>
                                        )}
                                    </div>
                                </li>
                            );
                        })}
                    </ul>
                </Modal.Body>
            </Modal>

            {/* Resources modal */}
            <Modal isOpen={showResources} onClose={() => setShowResources(false)} size="sm">
                <Modal.Header
                    title={`${project.name} — Resources`}
                    subtitle={`${resources.length} resource${resources.length !== 1 ? "s" : ""} attached`}
                    icon={Paperclip}
                    headerColor={t.color}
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
                                            style={{ background: t.bg, color: t.color }}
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
        </div>
    );
}
