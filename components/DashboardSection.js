import Link from "next/link";
import DashboardModules from "@/components/DashboardModules";
import { computeStats, formatDate, isOverdue } from "@/lib/helpers";
import { Layers, CheckCircle2, Hourglass, RefreshCw, ArrowRight } from "lucide-react";

const CIRCUMFERENCE = 376.99;

const PRIORITY_CLS = {
    High: "bg-danger-light text-danger",
    Medium: "bg-amber-light text-amber",
    Low: "bg-teal-light text-teal",
};
const STATUS_CLS = {
    Pending: "bg-amber-light text-amber",
    "In Progress": "bg-blue-light text-blue",
    Completed: "bg-teal-light text-teal",
};

export default function DashboardSection({ initialTasks = [], initialTeam = [] }) {
    const tasks = initialTasks;
    const stats = computeStats(tasks);
    const offset = CIRCUMFERENCE - (stats.rate / 100) * CIRCUMFERENCE;

    const teamMap = {};
    initialTeam.forEach((m) => {
        teamMap[m.name] = m.projects;
    });

    const teamRows = Object.keys(teamMap)
        .map((name) => {
            const empTasks = tasks.filter((t) => {
                const members = (t.assignedMembers || []).map((m) =>
                    typeof m === "object" ? m.name : m
                );
                return members.includes(name);
            });
            return { name, ...computeStats(empTasks) };
        })
        .filter((r) => r.total > 0)
        .sort((a, b) => b.rate - a.rate);

    const recent = [...tasks]
        .sort((a, b) => new Date(b.startDate) - new Date(a.startDate))
        .slice(0, 5);

    const statCards = [
        {
            label: "Total Tasks",
            value: stats.total,
            Icon: Layers,
            accent: "bg-primary-light text-primary",
            border: "border-l-primary",
        },
        {
            label: "Completed",
            value: stats.completed,
            Icon: CheckCircle2,
            accent: "bg-teal-light text-teal",
            border: "border-l-teal",
        },
        {
            label: "Pending",
            value: stats.pending,
            Icon: Hourglass,
            accent: "bg-amber-light text-amber",
            border: "border-l-amber",
        },
        {
            label: "In Progress",
            value: stats.inProgress,
            Icon: RefreshCw,
            accent: "bg-blue-light text-blue",
            border: "border-l-blue",
        },
    ];

    return (
        <section>
            {/* Stat cards */}
            <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 mb-4">
                {statCards.map((c) => (
                    <div
                        key={c.label}
                        className={`bg-surface border border-border border-l-4 ${c.border} rounded-2xl p-4 flex items-center gap-3 shadow-sm hover:-translate-y-0.5 hover:shadow-md transition-all`}
                    >
                        <div
                            className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${c.accent}`}
                        >
                            <c.Icon size={20} />
                        </div>
                        <div className="min-w-0">
                            <p className="text-xs text-text-secondary font-medium">{c.label}</p>
                            <p className="font-mono text-2xl font-bold text-text-primary leading-tight">
                                {c.value}
                            </p>
                        </div>
                    </div>
                ))}
            </div>

            {/* Ring + Team productivity */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-4">
                {/* Completion ring */}
                <div className="bg-surface border border-border rounded-2xl p-5 shadow-sm flex flex-col">
                    <h2 className="text-sm font-semibold text-text-primary font-display mb-4">
                        Completion Rate
                    </h2>
                    <div className="relative w-36 h-36 mx-auto mb-4">
                        <svg viewBox="0 0 140 140" className="w-36 h-36 -rotate-90">
                            <circle
                                cx="70"
                                cy="70"
                                r="60"
                                fill="none"
                                stroke="var(--border-color, #E4E7EC)"
                                strokeWidth="12"
                            />
                            <circle
                                cx="70"
                                cy="70"
                                r="60"
                                fill="none"
                                stroke="#0D9488"
                                strokeWidth="12"
                                strokeLinecap="round"
                                strokeDasharray={CIRCUMFERENCE}
                                strokeDashoffset={offset}
                                style={{ transition: "stroke-dashoffset .8s ease" }}
                            />
                        </svg>
                        <div className="absolute inset-0 flex flex-col items-center justify-center">
                            <span className="font-mono text-2xl font-bold text-text-primary">
                                {stats.rate}%
                            </span>
                            <span className="text-xs text-text-muted">Completed</span>
                        </div>
                    </div>
                    <div className="space-y-2 text-sm text-text-secondary">
                        {[
                            { dot: "bg-teal", label: "Completed", val: stats.completed },
                            { dot: "bg-blue", label: "In Progress", val: stats.inProgress },
                            { dot: "bg-amber", label: "Pending", val: stats.pending },
                        ].map(({ dot, label, val }) => (
                            <div key={label} className="flex items-center gap-2">
                                <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${dot}`} />
                                <span className="flex-1">{label}</span>
                                <b className="font-mono text-text-primary">{val}</b>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Team productivity */}
                <div className="lg:col-span-2 bg-surface border border-border rounded-2xl p-5 shadow-sm flex flex-col">
                    <div className="flex items-center justify-between mb-4">
                        <h2 className="text-sm font-semibold text-text-primary font-display">
                            Team Productivity
                        </h2>
                        <span className="text-xs text-text-muted">Completion % by employee</span>
                    </div>
                    <div className="flex flex-col gap-3 flex-1">
                        {teamRows.length ? (
                            teamRows.map((r) => (
                                <div key={r.name}>
                                    <div className="flex justify-between text-sm mb-1">
                                        <span className="text-text-primary">{r.name}</span>
                                        <b className="font-mono text-text-primary">
                                            {r.completed}/{r.total} · {r.rate}%
                                        </b>
                                    </div>
                                    <div className="h-2 rounded-full bg-border overflow-hidden">
                                        <div
                                            className="h-full rounded-full bg-gradient-to-r from-primary to-violet-500"
                                            style={{
                                                width: `${r.rate}%`,
                                                transition: "width .6s ease",
                                            }}
                                        />
                                    </div>
                                </div>
                            ))
                        ) : (
                            <p className="text-sm text-text-muted">
                                No tasks yet — add one to see productivity here.
                            </p>
                        )}
                    </div>
                </div>
            </div>

            {/* Recent tasks */}
            <div className="bg-surface border border-border rounded-2xl p-5 shadow-sm">
                <div className="flex items-center justify-between mb-4">
                    <h2 className="text-sm font-semibold text-text-primary font-display">
                        Recent Tasks
                    </h2>
                    <Link
                        href="/tasks"
                        className="text-xs text-primary font-semibold hover:underline flex items-center gap-1"
                    >
                        View all <ArrowRight size={12} />
                    </Link>
                </div>
                <div className="overflow-x-auto rounded-xl border border-border">
                    <table className="w-full text-sm text-text-primary">
                        <thead>
                            <tr className="border-b border-border">
                                {["Task", "Employee", "Priority", "Status", "Deadline"].map((h) => (
                                    <th
                                        key={h}
                                        className="px-3 py-2.5 text-left text-xs font-semibold text-text-secondary uppercase tracking-wide whitespace-nowrap"
                                    >
                                        {h}
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {recent.length ? (
                                recent.map((t) => (
                                    <tr
                                        key={t._id}
                                        className="border-b border-border last:border-0 hover:bg-surface-2 transition-colors"
                                    >
                                        <td className="px-3 py-3 font-medium">{t.title}</td>
                                        <td className="px-3 py-3 text-text-secondary">
                                            {(t.assignedMembers || [])
                                                .map((m) => (typeof m === "object" ? m.name : m))
                                                .join(", ") || "—"}
                                        </td>
                                        <td className="px-3 py-3">
                                            <span
                                                className={`inline-block text-xs font-semibold px-2.5 py-1 rounded-full ${PRIORITY_CLS[t.priority] ?? ""}`}
                                            >
                                                {t.priority}
                                            </span>
                                        </td>
                                        <td className="px-3 py-3">
                                            <span
                                                className={`inline-block text-xs font-semibold px-2.5 py-1 rounded-full ${STATUS_CLS[t.status] ?? ""}`}
                                            >
                                                {t.status}
                                            </span>
                                        </td>
                                        <td
                                            className={`px-3 py-3 ${isOverdue(t) ? "text-danger font-semibold" : "text-text-secondary"}`}
                                        >
                                            {formatDate(t.deadline)}
                                        </td>
                                    </tr>
                                ))
                            ) : (
                                <tr>
                                    <td
                                        colSpan={5}
                                        className="px-3 py-8 text-center text-sm text-text-muted"
                                    >
                                        No tasks yet.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
            <DashboardModules />
        </section>
    );
}
