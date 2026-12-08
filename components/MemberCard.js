"use client";

import { useState } from "react";
import {
    Pencil,
    Trash2,
    Mail,
    ClipboardList,
    FolderKanban,
    ShieldCheck,
    Copy,
    Check,
} from "lucide-react";
import { initials } from "@/lib/helpers";
import Modal from "@/components/Modal";

// Maps each position to project design tokens — no arbitrary hex.
const POSITION_META = {
    intern: { label: "Intern", color: "#f59e0b", bg: "#fffbeb", text: "#92400e" }, // amber
    frontend: { label: "Frontend", color: "#4f46e5", bg: "#eef2ff", text: "#3730a3" }, // indigo/primary
    backend: { label: "Backend", color: "#0d9488", bg: "#e6fffa", text: "#134e4a" }, // teal
    fullStack: { label: "Full Stack", color: "#3b82f6", bg: "#eff6ff", text: "#1e40af" }, // blue
};
const DEFAULT_META = { label: "Member", color: "#4f46e5", bg: "#eef2ff", text: "#3730a3" };
const INACTIVE_META = { label: "Inactive", color: "#98a2b3", bg: "#f5f6fa", text: "#667085" };

const MAX_TAGS = 3;

export default function MemberCard({ member, tasks = [], isAdmin, onEdit, onDelete }) {
    const [showProjects, setShowProjects] = useState(false);
    const [copied, setCopied] = useState(false);

    function copyEmail() {
        navigator.clipboard.writeText(member.workingEmail);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    }

    const inactive = member.isActive === false;
    const projects = member.projects || [];
    const meta = inactive ? INACTIVE_META : (POSITION_META[member.position] ?? DEFAULT_META);

    const visibleProjects = projects.slice(0, MAX_TAGS);
    const overflow = projects.length - MAX_TAGS;

    return (
        <div
            className="group relative bg-surface border border-border rounded-2xl hover:-translate-y-0.5 hover:shadow-md transition-all overflow-hidden"
            style={{ opacity: inactive ? 0.72 : 1 }}
        >
            {/* left accent */}
            <div
                className="absolute inset-y-0 left-0 w-1 rounded-l-2xl"
                style={{ background: meta.color }}
            />

            <div className="pl-5 pr-3 pt-3 pb-3">
                {/* ── Avatar + name row ── */}
                <div className="flex items-center gap-2.5 mb-2">
                    {/* avatar */}
                    <div
                        className="w-10 h-10 rounded-xl flex items-center justify-center font-bold text-sm shrink-0"
                        style={{ background: meta.bg, color: meta.color }}
                    >
                        {initials(member.name)}
                    </div>

                    {/* name + badges */}
                    <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-text-primary truncate leading-tight">
                            {member.name}
                        </p>
                        {member.workingEmail && (
                            <div className="flex items-center gap-1 min-w-0">
                                <Mail
                                    size={10}
                                    className="shrink-0"
                                    style={{ color: meta.color }}
                                />
                                <span className="text-[0.65rem] text-text-muted truncate">
                                    {member.workingEmail}
                                </span>
                                {isAdmin && (
                                    <button
                                        onClick={copyEmail}
                                        title={copied ? "Copied!" : "Copy email"}
                                        className="shrink-0 opacity-0 group-hover:opacity-100 transition-all ml-0.5"
                                    >
                                        {copied ? (
                                            <Check size={10} className="text-teal" />
                                        ) : (
                                            <Copy
                                                size={10}
                                                className="text-text-muted hover:text-text-primary transition-colors"
                                            />
                                        )}
                                    </button>
                                )}
                            </div>
                        )}
                    </div>

                    {/* action buttons — appear on hover */}
                    {isAdmin && (
                        <div className="flex gap-1 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
                            <button
                                onClick={() => onEdit(member)}
                                className="w-6 h-6 rounded-lg border border-border bg-surface flex items-center justify-center text-text-muted hover:bg-primary-light hover:text-primary hover:border-primary transition-colors"
                                title="Edit member"
                            >
                                <Pencil size={11} />
                            </button>
                            <button
                                onClick={() => onDelete(member)}
                                className="w-6 h-6 rounded-lg border border-border bg-surface flex items-center justify-center text-text-muted hover:bg-danger-light hover:text-danger hover:border-danger transition-colors"
                                title="Delete member"
                            >
                                <Trash2 size={11} />
                            </button>
                        </div>
                    )}
                </div>

                {/* ── Badge row ── */}
                <div className="flex flex-wrap items-center gap-1 mb-2">
                    <span
                        className="text-[0.6rem] font-semibold px-1.5 py-0.5 rounded-full"
                        style={{ background: meta.bg, color: meta.text }}
                    >
                        {meta.label}
                    </span>
                    {member.role === "admin" && (
                        <span className="inline-flex items-center gap-0.5 text-[0.6rem] font-semibold px-1.5 py-0.5 rounded-full bg-amber-light text-amber">
                            <ShieldCheck size={8} />
                            Admin
                        </span>
                    )}
                    {inactive && (
                        <span className="text-[0.6rem] font-semibold px-1.5 py-0.5 rounded-full bg-border text-text-muted">
                            Inactive
                        </span>
                    )}
                </div>

                {/* ── Stats row ── */}
                <div
                    className="flex items-center gap-3 text-xs mb-2 px-2.5 py-1.5 rounded-lg"
                    style={{ background: `${meta.color}12` }}
                >
                    <span className="flex items-center gap-1">
                        <ClipboardList size={11} style={{ color: meta.color }} />
                        <span className="font-semibold text-text-primary">{tasks.length}</span>
                        <span className="text-text-muted">task{tasks.length !== 1 ? "s" : ""}</span>
                    </span>
                    <span className="w-px h-3 bg-border" />
                    <span className="flex items-center gap-1">
                        <FolderKanban size={11} style={{ color: meta.color }} />
                        <span className="font-semibold text-text-primary">{projects.length}</span>
                        <span className="text-text-muted">
                            project{projects.length !== 1 ? "s" : ""}
                        </span>
                    </span>
                </div>

                {/* ── Project tags ── */}
                <div className="flex flex-wrap gap-1">
                    {visibleProjects.map((p) => {
                        const id = p?._id ?? p;
                        const name = p?.name ?? p;
                        return (
                            <span
                                key={id}
                                className="text-xs px-2.5 py-1 rounded-full border font-medium"
                                style={{
                                    color: meta.color,
                                    borderColor: `${meta.color}30`,
                                    background: meta.bg,
                                }}
                            >
                                {name}
                            </span>
                        );
                    })}

                    {overflow > 0 && (
                        <button
                            onClick={() => setShowProjects(true)}
                            className="text-xs px-2.5 py-1 rounded-full border font-semibold transition-opacity hover:opacity-70"
                            style={{
                                color: meta.color,
                                borderColor: `${meta.color}30`,
                                background: meta.bg,
                            }}
                        >
                            +{overflow} more
                        </button>
                    )}

                    {!projects.length && (
                        <span className="text-xs text-text-muted italic">No projects assigned</span>
                    )}
                </div>
            </div>

            {/* Projects detail modal */}
            <Modal isOpen={showProjects} onClose={() => setShowProjects(false)} size="sm">
                <Modal.Header
                    title={`${member.name}'s Projects`}
                    subtitle={`${projects.length} project${projects.length !== 1 ? "s" : ""} assigned`}
                    icon={FolderKanban}
                    headerColor={meta.color}
                    onClose={() => setShowProjects(false)}
                />
                <Modal.Body>
                    {projects.length ? (
                        <ul className="space-y-2">
                            {projects.map((p) => {
                                const id = p?._id ?? p;
                                const name = p?.name ?? p;
                                return (
                                    <li
                                        key={id}
                                        className="flex items-center gap-3 px-3 py-2.5 rounded-xl border border-border bg-surface"
                                    >
                                        <span
                                            className="w-2 h-2 rounded-full shrink-0"
                                            style={{ background: meta.color }}
                                        />
                                        <span className="text-sm text-text-primary font-medium">
                                            {name}
                                        </span>
                                    </li>
                                );
                            })}
                        </ul>
                    ) : (
                        <p className="text-sm text-text-muted text-center py-6">
                            No projects assigned.
                        </p>
                    )}
                </Modal.Body>
            </Modal>
        </div>
    );
}
