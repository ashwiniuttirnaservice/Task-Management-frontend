"use client";

import { useState, useMemo, useTransition, useEffect } from "react";
import MultiSelectFilter from "@/components/MultiSelectFilter";
import TaskTimestamps from "@/components/TaskTimestamps";
import { useUI } from "@/context/UIContext";
import { useAuth } from "@/context/AuthContext";
import { deleteProject } from "@/actions/projectActions";
import { formatSize } from "@/lib/resourceUtils";
import Pagination from "@/components/Pagination";
import {
    Plus,
    FolderOpen,
    Pencil,
    Trash2,
    GitBranch,
    FileText,
    CloudUpload,
    Palette,
    Link,
    Box,
    Image as ImageIcon,
    Video,
    FileSpreadsheet,
    Lightbulb,
    Zap,
    PauseCircle,
    CheckCircle2,
    Search,
    CalendarDays,
    CalendarCheck,
    Hash,
    Users,
    Paperclip,
    SlidersHorizontal,
    ChevronDown,
    ChevronUp,
    X,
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
    image: ImageIcon,
    pdf: FileText,
    video: Video,
    excel: FileSpreadsheet,
    link: Link,
    other: Box,
};

const memberKey = (m) => (typeof m === "string" ? m : (m?._id ?? "")).toString();

function Chip({ label, onRemove }) {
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

// ── project card (inline colours so it renders regardless of Tailwind config) ──

const THEME = {
    planning: {
        c1: "#2563eb",
        c2: "#60a5fa",
        tint: "rgba(37,99,235,0.08)",
        border: "rgba(37,99,235,0.30)",
        box: "rgba(37,99,235,0.10)",
    },
    active: {
        c1: "#0d9488",
        c2: "#34d399",
        tint: "rgba(13,148,136,0.08)",
        border: "rgba(13,148,136,0.30)",
        box: "rgba(13,148,136,0.10)",
    },
    onHold: {
        c1: "#d97706",
        c2: "#fbbf24",
        tint: "rgba(217,119,6,0.08)",
        border: "rgba(217,119,6,0.30)",
        box: "rgba(217,119,6,0.10)",
    },
    completed: {
        c1: "#64748b",
        c2: "#94a3b8",
        tint: "rgba(100,116,139,0.07)",
        border: "rgba(100,116,139,0.28)",
        box: "rgba(100,116,139,0.10)",
    },
};

const fmtDate = (d) =>
    d
        ? new Date(d).toLocaleDateString("en-GB", {
              day: "2-digit",
              month: "short",
              year: "numeric",
          })
        : "";

function InfoCell({ Icon, label, value, color }) {
    return (
        <div className="min-w-0">
            <p className="flex items-center gap-1 text-[0.62rem] uppercase tracking-wider font-semibold text-text-muted">
                <Icon size={10} style={{ color }} />
                {label}
            </p>
            <p className="text-xs font-semibold text-text-primary truncate">{value}</p>
        </div>
    );
}

function ProjectCard({ project, isAdmin, onEdit, onDelete }) {
    const [showAll, setShowAll] = useState(false);
    const st = STATUS_STYLES[project.status] ?? STATUS_STYLES.planning;
    const key = STATUS_STYLES[project.status] ? project.status : "planning";
    const t = THEME[key];
    const resources = project.resources ?? [];
    const members = (project.members ?? []).filter((m) => m);
    const visibleResources = showAll ? resources : resources.slice(0, 3);

    return (
        <div
            className="relative overflow-hidden flex flex-col rounded-2xl border bg-surface shadow-sm hover:shadow-lg hover:-translate-y-0.5 transition-all"
            style={{
                borderColor: t.border,
                backgroundImage: `linear-gradient(160deg, ${t.tint}, transparent 60%)`,
            }}
        >
            <div
                className="h-1.5 w-full"
                style={{ backgroundImage: `linear-gradient(90deg, ${t.c1}, ${t.c2})` }}
            />
            <div className="p-4 flex flex-col flex-1">
                {/* status badge + key + actions */}
                <div className="flex items-center justify-between gap-2 mb-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                        <span
                            className="inline-flex items-center gap-1 text-[0.68rem] font-bold px-2.5 py-0.5 rounded-full text-white"
                            style={{ backgroundImage: `linear-gradient(90deg, ${t.c1}, ${t.c2})` }}
                        >
                            <st.Icon size={10} />
                            {st.label}
                        </span>
                        {project.key && (
                            <span className="inline-flex items-center gap-0.5 text-[0.68rem] font-semibold px-2 py-0.5 rounded-full bg-border text-text-secondary">
                                <Hash size={10} />
                                {project.key}
                            </span>
                        )}
                    </div>
                    {isAdmin && (
                        <div className="flex gap-1 shrink-0">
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

                {/* name + description */}
                <h3 className="text-sm font-semibold text-text-primary leading-snug mb-1">
                    {project.name}
                </h3>
                {project.description ? (
                    <p className="text-xs text-text-muted mb-3 leading-relaxed line-clamp-3">
                        {project.description}
                    </p>
                ) : (
                    <p className="text-xs text-text-muted italic mb-3">No description</p>
                )}

                {/* Start Date / End Date / Members / Resources */}
                <div
                    className="grid grid-cols-2 gap-x-3 gap-y-2.5 rounded-xl border p-3 mb-3"
                    style={{ background: t.box, borderColor: t.border }}
                >
                    <InfoCell
                        Icon={CalendarDays}
                        label="Start Date"
                        value={fmtDate(project.startDate) || "—"}
                        color={t.c1}
                    />
                    <InfoCell
                        Icon={CalendarCheck}
                        label="End Date"
                        value={fmtDate(project.endDate) || "Ongoing"}
                        color={t.c1}
                    />
                    <InfoCell Icon={Users} label="Members" value={members.length} color={t.c1} />
                    <InfoCell
                        Icon={Paperclip}
                        label="Resources"
                        value={resources.length}
                        color={t.c1}
                    />
                </div>

                {/* members */}
                {members.length > 0 && (
                    <div className="flex items-center gap-2 mb-3 min-w-0">
                        <div className="flex -space-x-2 shrink-0">
                            {members.slice(0, 5).map((m) => {
                                const name = typeof m === "string" ? "?" : m.name;
                                const id = typeof m === "string" ? m : m._id;
                                return (
                                    <span
                                        key={id}
                                        title={name}
                                        className="w-6 h-6 rounded-full border-2 border-surface flex items-center justify-center text-[0.5rem] font-bold text-white bg-gradient-to-br from-primary to-violet-500"
                                    >
                                        {initials(name)}
                                    </span>
                                );
                            })}
                        </div>
                        <span className="text-xs text-text-secondary truncate">
                            {members
                                .slice(0, 2)
                                .map((m) => (typeof m === "string" ? "?" : m.name))
                                .join(", ")}
                            {members.length > 2 ? ` +${members.length - 2} more` : ""}
                        </span>
                    </div>
                )}

                {/* resources */}
                <div className="mb-3">
                    {resources.length === 0 ? (
                        <span className="text-xs text-text-muted">No resources</span>
                    ) : (
                        <>
                            <span className="text-[0.68rem] text-text-muted uppercase tracking-wider font-semibold block mb-1.5">
                                Resources ({resources.length})
                            </span>
                            <div className="space-y-1">
                                {visibleResources.map((r) => {
                                    const Icon = TYPE_ICONS[r.type] ?? Link;
                                    return (
                                        <a
                                            key={r._id}
                                            href={r.url}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="flex items-center gap-1.5 text-xs text-primary hover:underline min-w-0"
                                        >
                                            <Icon size={12} className="shrink-0" />
                                            <span className="truncate">
                                                {r.title || r.fileName || r.url}
                                            </span>
                                            {r.source === "upload" && r.size > 0 && (
                                                <span className="text-text-muted shrink-0">
                                                    · {formatSize(r.size)}
                                                </span>
                                            )}
                                            {r.category && (
                                                <span className="text-text-muted shrink-0">
                                                    · {r.category}
                                                </span>
                                            )}
                                        </a>
                                    );
                                })}
                                {resources.length > 3 && (
                                    <button
                                        type="button"
                                        onClick={() => setShowAll((v) => !v)}
                                        className="text-xs font-semibold text-text-muted hover:text-primary transition-colors"
                                    >
                                        {showAll ? "Show less" : `+${resources.length - 3} more`}
                                    </button>
                                )}
                            </div>
                        </>
                    )}
                </div>

                {/* created / updated */}
                <div className="mt-auto pt-3 border-t border-border/60">
                    <TaskTimestamps task={project} />
                </div>
            </div>
        </div>
    );
}

export default function ProjectsSection({ initialProjects = [], initialTeam = [] }) {
    const { openAddProjectModal, openEditProjectModal, showToast, setTeamListForModal } = useUI();
    const { isAdmin } = useAuth();
    const [isPending, startTransition] = useTransition();

    useEffect(() => {
        setTeamListForModal(initialTeam);
    }, [initialTeam, setTeamListForModal]);

    // ── filters (client-side; the full project list is already loaded) ──
    const [filtersOpen, setFiltersOpen] = useState(false);
    const [search, setSearch] = useState("");
    const [filterProjects, setFilterProjects] = useState([]); // project ids
    const [filterMembers, setFilterMembers] = useState([]); // member ids
    const [filterMemberStatus, setFilterMemberStatus] = useState(""); // "" | active | inactive
    const [filterStatus, setFilterStatus] = useState(""); // project status

    const teamById = useMemo(() => {
        const map = new Map();
        initialTeam.forEach((m) => map.set(memberKey(m), m));
        return map;
    }, [initialTeam]);

    const isActiveMember = (m) => teamById.get(memberKey(m))?.isActive !== false;

    const eligibleTeam = useMemo(
        () => initialTeam.filter((m) => m.role !== "admin"),
        [initialTeam]
    );

    const memberOptions = useMemo(
        () =>
            eligibleTeam
                .filter((m) =>
                    filterMemberStatus === "active"
                        ? m.isActive !== false
                        : filterMemberStatus === "inactive"
                          ? m.isActive === false
                          : true
                )
                .map((m) => ({ value: memberKey(m), label: m.name, sub: m.position })),
        [eligibleTeam, filterMemberStatus]
    );

    const projectOptions = useMemo(
        () =>
            initialProjects.map((p) => ({
                value: p._id,
                label: p.name,
                sub: STATUS_STYLES[p.status]?.label,
            })),
        [initialProjects]
    );

    function handleMemberStatus(val) {
        setFilterMemberStatus(val);
        if (val) {
            setFilterMembers((prev) =>
                prev.filter((id) => {
                    const m = teamById.get(id);
                    return m && (val === "active" ? m.isActive !== false : m.isActive === false);
                })
            );
        }
    }

    const projects = useMemo(() => {
        const q = search.trim().toLowerCase();
        return initialProjects.filter((p) => {
            const members = p.members ?? [];
            if (filterProjects.length && !filterProjects.includes(p._id)) return false;
            if (filterStatus && p.status !== filterStatus) return false;
            if (filterMembers.length && !members.some((m) => filterMembers.includes(memberKey(m))))
                return false;
            if (filterMemberStatus) {
                const want = filterMemberStatus === "active";
                if (!members.some((m) => isActiveMember(m) === want)) return false;
            }
            if (q) {
                const hay = `${p.name} ${p.description ?? ""} ${p.key ?? ""}`.toLowerCase();
                if (!hay.includes(q)) return false;
            }
            return true;
        });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [
        initialProjects,
        search,
        filterProjects,
        filterMembers,
        filterMemberStatus,
        filterStatus,
        teamById,
    ]);

    const activeFilters = [
        search && { key: "search", label: `"${search}"`, clear: () => setSearch("") },
        filterMemberStatus && {
            key: "ms",
            label: `Members: ${filterMemberStatus === "active" ? "Active" : "Inactive"}`,
            clear: () => handleMemberStatus(""),
        },
        filterStatus && {
            key: "st",
            label: `Status: ${STATUS_STYLES[filterStatus]?.label ?? filterStatus}`,
            clear: () => setFilterStatus(""),
        },
        ...filterMembers.map((id) => ({
            key: `m-${id}`,
            label: `Member: ${teamById.get(id)?.name ?? id}`,
            clear: () => setFilterMembers((p) => p.filter((x) => x !== id)),
        })),
        ...filterProjects.map((id) => ({
            key: `p-${id}`,
            label: `Project: ${initialProjects.find((p) => p._id === id)?.name ?? id}`,
            clear: () => setFilterProjects((p) => p.filter((x) => x !== id)),
        })),
    ].filter(Boolean);
    const hasFilters = activeFilters.length > 0;
    const [projectPage, setProjectPage] = useState(1);
    const projectPageSize = 9;

    useEffect(() => {
        setProjectPage(1);
    }, [search, filterProjects, filterMembers, filterMemberStatus, filterStatus]);

    const projectTotalPages = Math.max(1, Math.ceil(projects.length / projectPageSize));
    useEffect(() => {
        if (projectPage > projectTotalPages) setProjectPage(projectTotalPages);
    }, [projectPage, projectTotalPages]);

    const paginatedProjects = projects.slice(
        (projectPage - 1) * projectPageSize,
        projectPage * projectPageSize
    );

    function clearAll() {
        setSearch("");
        setFilterProjects([]);
        setFilterMembers([]);
        setFilterMemberStatus("");
        setFilterStatus("");
    }

    const selectCls =
        "w-full rounded-xl border border-border bg-surface text-text-primary text-sm px-3 py-2 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all";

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
                        {projects.length}
                        {hasFilters ? ` of ${initialProjects.length}` : ""} project
                        {projects.length !== 1 ? "s" : ""}
                    </span>
                </div>
                <div className="flex flex-wrap items-center gap-2 ml-auto">
                    <div className="flex items-center gap-2 bg-surface border border-border rounded-xl px-3 py-2 focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20 transition-all min-w-[200px]">
                        <Search size={14} className="text-text-muted shrink-0" />
                        <input
                            type="text"
                            placeholder="Search projects…"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            className="border-none bg-transparent outline-none w-full text-sm text-text-primary placeholder:text-text-muted"
                        />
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
                    {isAdmin && (
                        <button
                            onClick={openAddProjectModal}
                            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-primary to-primary-dark text-white text-sm font-semibold shadow-[0_4px_12px_rgba(79,70,229,.3)] hover:-translate-y-px transition-all"
                        >
                            <Plus size={15} /> Add Project
                        </button>
                    )}
                </div>
            </div>

            {filtersOpen && (
                <div className="bg-surface border border-border rounded-2xl shadow-sm p-4 mb-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    <div>
                        <label className="block text-xs font-semibold text-text-secondary mb-1">
                            Member Status
                        </label>
                        <select
                            className={selectCls}
                            value={filterMemberStatus}
                            onChange={(e) => handleMemberStatus(e.target.value)}
                        >
                            <option value="">Active + Inactive</option>
                            <option value="active">Active only</option>
                            <option value="inactive">Inactive only</option>
                        </select>
                    </div>
                    <MultiSelectFilter
                        label="Team Members"
                        options={memberOptions}
                        value={filterMembers}
                        onChange={setFilterMembers}
                        placeholder="All Members"
                        searchPlaceholder="Search members…"
                        emptyText="No members."
                        showAvatar
                    />
                    <MultiSelectFilter
                        label="Projects"
                        options={projectOptions}
                        value={filterProjects}
                        onChange={setFilterProjects}
                        placeholder="All Projects"
                        searchPlaceholder="Search projects…"
                        emptyText="No projects."
                    />
                    <div>
                        <label className="block text-xs font-semibold text-text-secondary mb-1">
                            Project Status
                        </label>
                        <select
                            className={selectCls}
                            value={filterStatus}
                            onChange={(e) => setFilterStatus(e.target.value)}
                        >
                            <option value="">All Statuses</option>
                            {Object.entries(STATUS_STYLES).map(([k, v]) => (
                                <option key={k} value={k}>
                                    {v.label}
                                </option>
                            ))}
                        </select>
                    </div>
                </div>
            )}

            {hasFilters && (
                <div className="mb-4 flex flex-wrap items-center gap-1.5">
                    <span className="text-xs text-text-muted">Active:</span>
                    {activeFilters.map((f) => (
                        <Chip key={f.key} label={f.label} onRemove={f.clear} />
                    ))}
                    <button
                        onClick={clearAll}
                        className="text-xs text-text-muted hover:text-danger transition-colors underline-offset-2 hover:underline ml-1"
                    >
                        Clear all
                    </button>
                </div>
            )}

            {projects.length > 0 && (
                <Pagination
                    page={projectPage}
                    totalItems={projects.length}
                    pageSize={projectPageSize}
                    onPageChange={setProjectPage}
                />
            )}

            {projects.length === 0 ? (
                <div className="bg-surface border border-border rounded-2xl p-12 text-center">
                    <FolderOpen size={36} className="text-text-muted opacity-40 mx-auto mb-3" />
                    <p className="text-sm text-text-muted">
                        {hasFilters
                            ? "No projects match the current filters."
                            : isAdmin
                              ? "No projects yet. Add one to get started."
                              : "No projects yet."}
                    </p>
                </div>
            ) : (
                <div
                    className={`grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 ${isPending ? "opacity-60 pointer-events-none" : ""}`}
                >
                    {paginatedProjects.map((project) => (
                        <ProjectCard
                            key={project._id}
                            project={project}
                            isAdmin={isAdmin}
                            onEdit={openEditProjectModal}
                            onDelete={handleDelete}
                        />
                    ))}
                </div>
            )}

        </div>
    );
}
