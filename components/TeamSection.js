"use client";

import { useState, useMemo, useTransition, useEffect } from "react";
import { useUI } from "@/context/UIContext";
import { useAuth } from "@/context/AuthContext";
import { deleteMember } from "@/actions/teamActions";
import { initials } from "@/lib/helpers";
import { confirmDelete } from "@/lib/confirm";
import {
    UserPlus,
    Search,
    X,
    XCircle,
    Pencil,
    Trash2,
    Mail,
    Users,
    UserCheck,
    UserX,
    ClipboardList,
    FolderKanban,
    ShieldCheck,
} from "lucide-react";

const POSITION_LABELS = {
    intern: "Intern",
    frontend: "Frontend",
    backend: "Backend",
    fullStack: "Full Stack",
};

// Inline hex so colours never depend on Tailwind tokens.
const POSITION_THEME = {
    intern: { a: "#d97706", b: "#fbbf24" },
    frontend: { a: "#4f46e5", b: "#8b5cf6" },
    backend: { a: "#0d9488", b: "#34d399" },
    fullStack: { a: "#db2777", b: "#fb7185" },
};
const DEFAULT_THEME = { a: "#2563eb", b: "#60a5fa" };
const INACTIVE_THEME = { a: "#64748b", b: "#94a3b8" };

const ALL = "all";

const selectCls =
    "rounded-xl border border-border bg-surface text-text-primary text-sm px-3 py-2 focus:outline-none focus:border-primary transition-all";

function Stat({ Icon, label, value, a, b }) {
    return (
        <div className="flex items-center gap-3 rounded-2xl border border-border bg-surface px-4 py-3">
            <span
                className="w-10 h-10 rounded-xl flex items-center justify-center text-white shrink-0"
                style={{ background: `linear-gradient(135deg, ${a}, ${b})` }}
            >
                <Icon size={18} />
            </span>
            <div className="min-w-0">
                <div className="text-xl font-bold text-text-primary leading-tight">{value}</div>
                <div className="text-xs text-text-muted truncate">{label}</div>
            </div>
        </div>
    );
}

export default function TeamSection({ initialTeam = [], initialTasks = [], initialProjects = [] }) {
    const {
        openAddMemberModal,
        openEditMemberModal,
        showToast,
        setTeamListForModal,
        setProjectListForModal,
    } = useUI();
    const { isAdmin } = useAuth();
    const [isPending, startTransition] = useTransition();

    const [tab, setTab] = useState("active");
    const [search, setSearch] = useState("");
    const [filterRole, setFilterRole] = useState(ALL);
    const [filterPosition, setFilterPosition] = useState(ALL);

    useEffect(() => {
        setTeamListForModal(initialTeam);
    }, [initialTeam, setTeamListForModal]);

    useEffect(() => {
        setProjectListForModal?.(initialProjects);
    }, [initialProjects, setProjectListForModal]);

    async function handleDelete(member) {
        const confirmed = await confirmDelete({
            title: "Delete this team member?",
            text: `"${member.name}" will be permanently removed.`,
        });
        if (!confirmed) return;
        startTransition(async () => {
            const result = await deleteMember(member._id);
            if (result.error) showToast(result.error, "danger");
            else showToast("Team member deleted.", "danger");
        });
    }

    const filtered = useMemo(() => {
        const term = search.toLowerCase();
        return initialTeam.filter((m) => {
            const matchesTab = tab === "active" ? m.isActive !== false : m.isActive === false;
            const matchesRole = filterRole === ALL || m.role === filterRole;
            const matchesPosition = filterPosition === ALL || m.position === filterPosition;
            const matchesSearch =
                !term ||
                m.name.toLowerCase().includes(term) ||
                (m.workingEmail || "").toLowerCase().includes(term) ||
                (m.personalEmail || "").toLowerCase().includes(term) ||
                (m.projects || []).some((p) =>
                    (typeof p === "string" ? p : (p.name ?? "")).toLowerCase().includes(term)
                );
            return matchesTab && matchesRole && matchesPosition && matchesSearch;
        });
    }, [initialTeam, tab, search, filterRole, filterPosition]);

    const activeCount = initialTeam.filter((m) => m.isActive !== false).length;
    const inactiveCount = initialTeam.filter((m) => m.isActive === false).length;
    const adminCount = initialTeam.filter((m) => m.role === "admin").length;

    const hasFilters = search || filterRole !== ALL || filterPosition !== ALL;

    function clearFilters() {
        setSearch("");
        setFilterRole(ALL);
        setFilterPosition(ALL);
    }

    return (
        <section>
            <div className="bg-surface border border-border rounded-2xl shadow-sm p-5">
                {/* Header */}
                <div className="flex flex-wrap items-start justify-between gap-3 mb-5">
                    <div>
                        <h2 className="text-base font-semibold text-text-primary font-display">
                            Team Members &amp; Assigned Projects
                        </h2>
                        <span className="text-xs text-text-muted">
                            Reference list used across the dashboard
                        </span>
                    </div>
                    {isAdmin && (
                        <button
                            onClick={openAddMemberModal}
                            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-primary to-primary-dark text-white text-sm font-semibold shadow-[0_4px_12px_rgba(79,70,229,.3)] hover:-translate-y-px transition-all"
                        >
                            <UserPlus size={15} /> Add Member
                        </button>
                    )}
                </div>

                {/* Stats */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-5">
                    <Stat
                        Icon={Users}
                        label="Total members"
                        value={initialTeam.length}
                        a="#4f46e5"
                        b="#8b5cf6"
                    />
                    <Stat
                        Icon={UserCheck}
                        label="Active"
                        value={activeCount}
                        a="#0d9488"
                        b="#34d399"
                    />
                    <Stat
                        Icon={UserX}
                        label="Inactive"
                        value={inactiveCount}
                        a="#64748b"
                        b="#94a3b8"
                    />
                    <Stat
                        Icon={ShieldCheck}
                        label="Admins"
                        value={adminCount}
                        a="#d97706"
                        b="#fbbf24"
                    />
                </div>

                {/* Tabs */}
                <div className="flex gap-1 border-b border-border mb-4">
                    {[
                        { key: "active", label: "Active", count: activeCount },
                        { key: "inactive", label: "Inactive", count: inactiveCount },
                    ].map(({ key, label, count }) => (
                        <button
                            key={key}
                            onClick={() => setTab(key)}
                            className={`pb-2.5 px-3 text-sm font-medium border-b-2 transition-colors ${
                                tab === key
                                    ? "border-primary text-primary font-semibold"
                                    : "border-transparent text-text-muted hover:text-text-primary"
                            }`}
                        >
                            {label}
                            <span
                                className={`ml-1.5 text-xs font-semibold px-1.5 py-0.5 rounded-full ${tab === key ? "bg-primary text-white" : "bg-border text-text-muted"}`}
                            >
                                {count}
                            </span>
                        </button>
                    ))}
                </div>

                {/* Filters */}
                <div className="flex flex-wrap gap-2 mb-5">
                    <div className="flex items-center gap-2 bg-surface border border-border rounded-xl px-3 py-2 focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20 transition-all min-w-[180px] flex-1 max-w-xs">
                        <Search size={14} className="text-text-muted shrink-0" />
                        <input
                            type="text"
                            placeholder="Search name, email, project…"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            className="border-none bg-transparent outline-none w-full text-sm text-text-primary placeholder:text-text-muted"
                        />
                        {search && (
                            <button
                                onClick={() => setSearch("")}
                                className="text-text-muted hover:text-text-primary"
                            >
                                <X size={14} />
                            </button>
                        )}
                    </div>

                    <select
                        className={selectCls}
                        value={filterRole}
                        onChange={(e) => setFilterRole(e.target.value)}
                    >
                        <option value={ALL}>All Roles</option>
                        <option value="employee">Employee</option>
                        <option value="admin">Admin</option>
                    </select>

                    <select
                        className={selectCls}
                        value={filterPosition}
                        onChange={(e) => setFilterPosition(e.target.value)}
                    >
                        <option value={ALL}>All Positions</option>
                        {Object.entries(POSITION_LABELS).map(([k, v]) => (
                            <option key={k} value={k}>
                                {v}
                            </option>
                        ))}
                    </select>

                    {hasFilters && (
                        <button
                            onClick={clearFilters}
                            className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-border bg-surface text-text-secondary text-sm font-semibold hover:bg-primary-light hover:text-primary hover:border-primary transition-colors"
                        >
                            <XCircle size={14} /> Clear
                        </button>
                    )}
                </div>

                {/* Cards */}
                <div
                    className={`grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 ${isPending ? "opacity-60 pointer-events-none" : ""}`}
                >
                    {filtered.map((member) => {
                        const empTasks = initialTasks.filter((t) => t.employeeName === member.name);
                        const inactive = member.isActive === false;
                        const projects = member.projects || [];
                        const th = inactive
                            ? INACTIVE_THEME
                            : (POSITION_THEME[member.position] ?? DEFAULT_THEME);
                        return (
                            <div
                                key={member._id}
                                className="relative overflow-hidden bg-surface border border-border rounded-2xl hover:-translate-y-0.5 hover:shadow-lg transition-all"
                                style={{ opacity: inactive ? 0.8 : 1 }}
                            >
                                {/* top accent strip */}
                                <div
                                    className="h-1.5"
                                    style={{
                                        background: `linear-gradient(90deg, ${th.a}, ${th.b})`,
                                    }}
                                />
                                <div
                                    className="p-4"
                                    style={{
                                        background: `linear-gradient(180deg, ${th.a}12 0%, transparent 70%)`,
                                    }}
                                >
                                    <div className="flex items-start gap-3 mb-3">
                                        <div
                                            className="w-12 h-12 rounded-2xl flex items-center justify-center font-bold text-sm text-white shrink-0 shadow-md"
                                            style={{
                                                background: `linear-gradient(135deg, ${th.a}, ${th.b})`,
                                            }}
                                        >
                                            {initials(member.name)}
                                        </div>
                                        <div className="min-w-0 flex-1">
                                            <div className="text-sm font-semibold text-text-primary flex items-center gap-1.5 flex-wrap">
                                                <span className="truncate">{member.name}</span>
                                                {inactive && (
                                                    <span className="text-[0.6rem] font-semibold px-1.5 py-0.5 rounded-full bg-border text-text-muted">
                                                        Inactive
                                                    </span>
                                                )}
                                            </div>
                                            <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                                                <span
                                                    className="text-[0.65rem] font-bold px-2 py-0.5 rounded-full text-white"
                                                    style={{
                                                        background: `linear-gradient(90deg, ${th.a}, ${th.b})`,
                                                    }}
                                                >
                                                    {POSITION_LABELS[member.position] ||
                                                        member.position ||
                                                        "Member"}
                                                </span>
                                                {member.role === "admin" && (
                                                    <span className="text-[0.65rem] font-bold px-2 py-0.5 rounded-full bg-amber-light text-amber">
                                                        Admin
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                        {isAdmin && (
                                            <div className="flex gap-1 shrink-0">
                                                <button
                                                    onClick={() => openEditMemberModal(member)}
                                                    className="w-7 h-7 rounded-lg border border-border bg-surface flex items-center justify-center text-text-muted hover:bg-primary-light hover:text-primary hover:border-primary transition-colors"
                                                    title="Edit member"
                                                >
                                                    <Pencil size={12} />
                                                </button>
                                                <button
                                                    onClick={() => handleDelete(member)}
                                                    className="w-7 h-7 rounded-lg border border-border bg-surface flex items-center justify-center text-text-muted hover:bg-danger-light hover:text-danger hover:border-danger transition-colors"
                                                    title="Delete member"
                                                >
                                                    <Trash2 size={12} />
                                                </button>
                                            </div>
                                        )}
                                    </div>

                                    {member.workingEmail && (
                                        <div className="flex items-center gap-1.5 text-xs text-text-secondary mb-3 min-w-0">
                                            <Mail
                                                size={12}
                                                className="shrink-0"
                                                style={{ color: th.a }}
                                            />
                                            <span className="truncate">{member.workingEmail}</span>
                                        </div>
                                    )}

                                    {/* mini stats */}
                                    <div className="grid grid-cols-2 gap-2 mb-3">
                                        <div
                                            className="rounded-xl px-3 py-2 flex items-center gap-2"
                                            style={{ background: `${th.a}14` }}
                                        >
                                            <ClipboardList size={14} style={{ color: th.a }} />
                                            <div>
                                                <div className="text-sm font-bold text-text-primary leading-none">
                                                    {empTasks.length}
                                                </div>
                                                <div className="text-[0.65rem] text-text-muted mt-0.5">
                                                    Task{empTasks.length !== 1 ? "s" : ""}
                                                </div>
                                            </div>
                                        </div>
                                        <div
                                            className="rounded-xl px-3 py-2 flex items-center gap-2"
                                            style={{ background: `${th.a}14` }}
                                        >
                                            <FolderKanban size={14} style={{ color: th.a }} />
                                            <div>
                                                <div className="text-sm font-bold text-text-primary leading-none">
                                                    {projects.length}
                                                </div>
                                                <div className="text-[0.65rem] text-text-muted mt-0.5">
                                                    Project{projects.length !== 1 ? "s" : ""}
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="flex flex-wrap gap-1.5">
                                        {projects.map((p) => {
                                            const id = p?._id ?? p;
                                            const name = p?.name ?? p;
                                            return (
                                                <span
                                                    key={id}
                                                    className="text-xs px-2.5 py-1 rounded-full border font-medium"
                                                    style={{
                                                        color: th.a,
                                                        borderColor: `${th.a}40`,
                                                        background: `${th.a}0f`,
                                                    }}
                                                >
                                                    {name}
                                                </span>
                                            );
                                        })}
                                        {!projects.length && (
                                            <span className="text-xs text-text-muted italic">
                                                No projects assigned
                                            </span>
                                        )}
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>

                {!filtered.length && (
                    <div className="text-center py-12">
                        <Users size={36} className="text-text-muted opacity-40 mx-auto mb-3" />
                        <p className="text-sm text-text-muted">
                            {hasFilters
                                ? "No members match your filters."
                                : tab === "active"
                                  ? "No active members yet. Add one to get started."
                                  : "No inactive members."}
                        </p>
                        {hasFilters && (
                            <button
                                onClick={clearFilters}
                                className="mt-3 text-sm text-primary hover:underline"
                            >
                                Clear filters
                            </button>
                        )}
                    </div>
                )}
            </div>
        </section>
    );
}
