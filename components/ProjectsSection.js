"use client";

import { useState, useMemo, useTransition, useEffect } from "react";
import MultiSelectFilter from "@/components/MultiSelectFilter";
import { useUI } from "@/context/UIContext";
import { useAuth } from "@/context/AuthContext";
import { deleteProject } from "@/actions/projectActions";
import { confirmDelete } from "@/lib/confirm";
import Pagination from "@/components/Pagination";
import {
    Plus,
    FolderOpen,
    Search,
    SlidersHorizontal,
    ChevronDown,
    ChevronUp,
    X,
} from "lucide-react";
import ProjectCard from "@/components/ProjectCard";
import { STATUS_STYLES } from "@/lib/projectConstants";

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

    async function handleDelete(project) {
        const confirmed = await confirmDelete({
            title: "Delete this project?",
            text: `"${project.name}" will be permanently removed.`,
        });
        if (!confirmed) return;
        startTransition(async () => {
            const result = await deleteProject(project._id);
            if (result.error) showToast(result.error, "danger");
            else showToast("Project deleted.", "danger");
        });
    }

    return (
        <div>
            {/* Header — single row */}
            <div className="flex flex-wrap items-center gap-2 mb-3">
                <div className="mr-auto">
                    <h2 className="text-base font-semibold text-text-primary font-display leading-tight">
                        Projects
                        <span className="ml-2 text-xs font-normal text-text-muted">
                            {projects.length}
                            {hasFilters ? ` of ${initialProjects.length}` : ""} project
                            {projects.length !== 1 ? "s" : ""}
                        </span>
                    </h2>
                </div>

                <div className="flex items-center gap-2 bg-surface border border-border rounded-xl px-3 py-1.5 focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20 transition-all min-w-[180px]">
                    <Search size={13} className="text-text-muted shrink-0" />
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
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-sm font-semibold transition-colors ${
                        hasFilters
                            ? "border-primary bg-primary-light text-primary"
                            : "border-border bg-surface text-text-secondary hover:bg-primary-light hover:text-primary hover:border-primary"
                    }`}
                >
                    <SlidersHorizontal size={13} />
                    Filters
                    {hasFilters && (
                        <span className="w-4 h-4 rounded-full bg-primary text-white text-[0.6rem] flex items-center justify-center font-bold">
                            {activeFilters.length}
                        </span>
                    )}
                    {filtersOpen ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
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

            {filtersOpen && (
                <div className="bg-surface border border-border rounded-2xl shadow-sm p-3 mb-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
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
                <div className="mb-3 flex flex-wrap items-center gap-1.5">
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

            <div className="mt-4">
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
        </div>
    );
}
