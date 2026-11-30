"use client";

import { useTransition, useEffect } from "react";
import { useUI } from "@/context/UIContext";
import { useAuth } from "@/context/AuthContext";
import { deleteProject } from "@/actions/projectActions";
import {
    Plus,
    FolderOpen,
    Pencil,
    Trash2,
    Calendar,
    GitBranch,
    FileText,
    CloudUpload,
    Palette,
    Link,
    Box,
    Lightbulb,
    Zap,
    PauseCircle,
    CheckCircle2,
} from "lucide-react";

function initials(name = "") {
    return name
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((w) => w[0]?.toUpperCase() ?? "")
        .join("");
}

const STATUS_STYLES = {
    planning: {
        label: "Planning",
        cls: "bg-blue-light text-blue border-blue/20",
        Icon: Lightbulb,
        iconCls: "text-blue",
    },
    active: {
        label: "Active",
        cls: "bg-teal-light text-teal border-teal/20",
        Icon: Zap,
        iconCls: "text-teal",
    },
    onHold: {
        label: "On Hold",
        cls: "bg-amber-light text-amber border-amber/20",
        Icon: PauseCircle,
        iconCls: "text-amber",
    },
    completed: {
        label: "Completed",
        cls: "bg-border text-text-secondary border-border",
        Icon: CheckCircle2,
        iconCls: "text-text-secondary",
    },
};

const TYPE_ICONS = {
    repository: GitBranch,
    document: FileText,
    deployment: CloudUpload,
    design: Palette,
    reference: Link,
    other: Box,
};

export default function ProjectsSection({ initialProjects = [], initialTeam = [] }) {
    const { openAddProjectModal, openEditProjectModal, showToast, setTeamListForModal } = useUI();
    const { isAdmin } = useAuth();
    const [isPending, startTransition] = useTransition();

    useEffect(() => {
        setTeamListForModal(initialTeam);
    }, [initialTeam, setTeamListForModal]);

    function handleDelete(project) {
        if (!confirm(`Delete project "${project.name}"? This cannot be undone.`)) return;
        startTransition(async () => {
            const result = await deleteProject(project._id);
            if (result.error) showToast(result.error, "danger");
            else showToast("Project deleted.", "danger");
        });
    }

    return (
        <div>
            {/* Header */}
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                <div>
                    <h2 className="text-base font-semibold text-text-primary font-display">
                        Projects
                    </h2>
                    <span className="text-xs text-text-muted">
                        {initialProjects.length} project{initialProjects.length !== 1 ? "s" : ""}
                    </span>
                </div>
                {isAdmin && (
                    <button
                        onClick={openAddProjectModal}
                        className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-primary to-primary-dark text-white text-sm font-semibold shadow-[0_4px_12px_rgba(79,70,229,.3)] hover:-translate-y-px transition-all"
                    >
                        <Plus size={15} /> Add Project
                    </button>
                )}
            </div>

            {initialProjects.length === 0 ? (
                <div className="bg-surface border border-border rounded-2xl p-12 text-center">
                    <FolderOpen size={36} className="text-text-muted opacity-40 mx-auto mb-3" />
                    <p className="text-sm text-text-muted">
                        {isAdmin ? "No projects yet. Add one to get started." : "No projects yet."}
                    </p>
                </div>
            ) : (
                <div
                    className={`grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 ${isPending ? "opacity-60 pointer-events-none" : ""}`}
                >
                    {initialProjects.map((project) => {
                        const st = STATUS_STYLES[project.status] ?? STATUS_STYLES.planning;
                        return (
                            <div
                                key={project._id}
                                className="bg-surface border border-border rounded-2xl p-5 shadow-sm flex flex-col hover:-translate-y-0.5 hover:shadow-md transition-all"
                            >
                                {/* Card header */}
                                <div className="flex items-start justify-between gap-2 mb-2">
                                    <div className="min-w-0 flex items-start gap-2.5">
                                        <span
                                            className={`mt-0.5 w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${st.cls} border`}
                                        >
                                            <st.Icon size={13} />
                                        </span>
                                        <div className="min-w-0">
                                            <h3 className="text-sm font-semibold text-text-primary leading-snug truncate">
                                                {project.name}
                                            </h3>
                                            <span
                                                className={`inline-block text-[0.65rem] font-semibold px-1.5 py-0.5 rounded-full border mt-0.5 ${st.cls}`}
                                            >
                                                {st.label}
                                            </span>
                                        </div>
                                    </div>
                                    {isAdmin && (
                                        <div className="flex gap-1 shrink-0">
                                            <button
                                                onClick={() => openEditProjectModal(project)}
                                                className="w-7 h-7 rounded-lg border border-border bg-surface flex items-center justify-center text-text-muted hover:bg-primary-light hover:text-primary hover:border-primary transition-colors"
                                                title="Edit"
                                            >
                                                <Pencil size={12} />
                                            </button>
                                            <button
                                                onClick={() => handleDelete(project)}
                                                className="w-7 h-7 rounded-lg border border-border bg-surface flex items-center justify-center text-text-muted hover:bg-danger-light hover:text-danger hover:border-danger transition-colors"
                                                title="Delete"
                                            >
                                                <Trash2 size={12} />
                                            </button>
                                        </div>
                                    )}
                                </div>

                                {project.description && (
                                    <p className="text-xs text-text-secondary leading-relaxed mb-2">
                                        {project.description}
                                    </p>
                                )}

                                {(project.startDate || project.endDate) && (
                                    <p className="text-xs text-text-muted mb-2">
                                        <Calendar size={12} className="inline mr-1" />
                                        {project.startDate
                                            ? new Date(project.startDate).toLocaleDateString()
                                            : "—"}
                                        {" → "}
                                        {project.endDate
                                            ? new Date(project.endDate).toLocaleDateString()
                                            : "ongoing"}
                                    </p>
                                )}

                                {/* Members */}
                                {(project.members ?? []).length > 0 && (
                                    <div className="flex items-center gap-1.5 mb-3">
                                        <div className="flex -space-x-2">
                                            {(project.members ?? []).slice(0, 5).map((m) => {
                                                const name = typeof m === "string" ? "?" : m.name;
                                                const id = typeof m === "string" ? m : m._id;
                                                return (
                                                    <span
                                                        key={id}
                                                        title={name}
                                                        className="w-6 h-6 rounded-full border-2 border-surface flex items-center justify-center text-[0.5rem] font-bold text-white bg-gradient-to-br from-primary to-violet-500 shrink-0"
                                                    >
                                                        {initials(name)}
                                                    </span>
                                                );
                                            })}
                                        </div>
                                        {(project.members ?? []).length > 5 && (
                                            <span className="text-xs text-text-muted">
                                                +{project.members.length - 5} more
                                            </span>
                                        )}
                                    </div>
                                )}

                                {/* Resources */}
                                <div className="mt-auto pt-3">
                                    {project.resources.length === 0 ? (
                                        <span className="text-xs text-text-muted">
                                            No resources
                                        </span>
                                    ) : (
                                        <>
                                            <span className="text-[0.68rem] text-text-muted uppercase tracking-wider font-semibold block mb-1.5">
                                                Resources ({project.resources.length})
                                            </span>
                                            <div className="space-y-1">
                                                {project.resources.slice(0, 4).map((r) => (
                                                    <a
                                                        key={r._id}
                                                        href={r.url}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        className="flex items-center gap-1.5 text-xs text-primary hover:underline truncate"
                                                    >
                                                        {(() => {
                                                            const Icon = TYPE_ICONS[r.type] ?? Link;
                                                            return (
                                                                <Icon
                                                                    size={12}
                                                                    className="shrink-0"
                                                                />
                                                            );
                                                        })()}
                                                        <span className="truncate">{r.title}</span>
                                                        {r.category && (
                                                            <span className="text-text-muted shrink-0">
                                                                · {r.category}
                                                            </span>
                                                        )}
                                                    </a>
                                                ))}
                                                {project.resources.length > 4 && (
                                                    <span className="text-xs text-text-muted">
                                                        +{project.resources.length - 4} more
                                                    </span>
                                                )}
                                            </div>
                                        </>
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
