"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTransition } from "react";
import { useUI } from "@/context/UIContext";
import { useAuth } from "@/context/AuthContext";
import { clearAllTasks } from "@/actions/taskActions";
import {
    Kanban,
    LayoutDashboard,
    ListChecks,
    BarChart2,
    Users,
    FolderOpen,
    Trash2,
    User,
} from "lucide-react";

const ADMIN_NAV = [
    { href: "/dashboard", label: "Dashboard", Icon: LayoutDashboard },
    { href: "/tasks", label: "Task Management", Icon: ListChecks },
    { href: "/reports", label: "Reports", Icon: BarChart2 },
    { href: "/members", label: "Team Members", Icon: Users },
    { href: "/projects", label: "Projects", Icon: FolderOpen },
];

const EMPLOYEE_NAV = [
    { href: "/my-tasks", label: "My Tasks", Icon: ListChecks },
    { href: "/profile", label: "My Profile", Icon: User },
];

export default function Sidebar() {
    const { sidebarOpen, setSidebarOpen, showToast } = useUI();
    const { isAdmin, user } = useAuth();
    const [, startTransition] = useTransition();
    const pathname = usePathname();

    function handleClearData(e) {
        e.preventDefault();
        if (!confirm("This will permanently delete all tasks from the database. Continue?")) return;
        startTransition(async () => {
            const result = await clearAllTasks();
            if (result.error) showToast?.(result.error, "danger");
            else showToast?.("All tasks cleared.", "danger");
        });
    }

    return (
        <>
            {/* Sidebar */}
            <aside
                className={[
                    "fixed top-0 left-0 bottom-0 w-[260px] z-[1040]",
                    "bg-gradient-to-b from-gray-900 to-[#0B1120]",
                    "text-slate-300 flex flex-col px-4 py-6",
                    "transition-transform duration-200",
                    sidebarOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0",
                    "shadow-lg lg:shadow-none",
                ].join(" ")}
            >
                {/* Brand */}
                <div className="flex items-center gap-3 px-2 pb-6">
                    <span className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary to-violet-600 flex items-center justify-center text-white shadow-[0_4px_12px_rgba(79,70,229,.45)] shrink-0">
                        <Kanban size={18} />
                    </span>
                    <span className="text-white font-bold text-xl tracking-tight font-display">
                        UttirnaTaskPilot
                    </span>
                </div>

                {/* Nav */}
                <nav className="flex flex-col gap-0.5 flex-1 mt-1">
                    <span className="text-[0.68rem] uppercase tracking-widest text-slate-500 font-semibold mx-2 mt-4 mb-1">
                        Workspace
                    </span>

                    {(isAdmin ? ADMIN_NAV : EMPLOYEE_NAV).map((item) => {
                        const active = pathname.startsWith(item.href);
                        return (
                            <Link
                                key={item.href}
                                href={item.href}
                                onClick={() => setSidebarOpen(false)}
                                className={[
                                    "flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 relative",
                                    active
                                        ? "bg-gradient-to-r from-primary/35 to-primary/10 text-white shadow-[inset_0_0_0_1px_rgba(124,58,237,.25),0_4px_14px_rgba(79,70,229,.25)]"
                                        : "text-slate-400 hover:bg-white/[.06] hover:text-white hover:translate-x-0.5",
                                ].join(" ")}
                            >
                                {active && (
                                    <span className="absolute -left-4 top-2 bottom-2 w-1 bg-primary rounded-r-sm" />
                                )}
                                <item.Icon size={16} className="shrink-0" />
                                <span>{item.label}</span>
                            </Link>
                        );
                    })}

                    {isAdmin && (
                        <>
                            <span className="text-[0.68rem] uppercase tracking-widest text-slate-500 font-semibold mx-2 mt-5 mb-1">
                                System
                            </span>
                            <button
                                type="button"
                                onClick={handleClearData}
                                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-slate-400 hover:bg-white/[.06] hover:text-white transition-all duration-200"
                            >
                                <Trash2 size={16} className="shrink-0" />
                                <span>Clear All Data</span>
                            </button>
                        </>
                    )}
                </nav>

                {/* Footer / user card */}
                <div className="mt-auto pt-4 border-t border-white/[.08]">
                    <div className="flex items-center gap-3 p-2">
                        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-teal to-teal-400 flex items-center justify-center text-white text-sm font-bold shrink-0">
                            {user?.name?.charAt(0)?.toUpperCase() ?? "U"}
                        </div>
                        <div className="min-w-0">
                            <div className="text-white text-sm font-semibold truncate">
                                {user?.name ?? "—"}
                            </div>
                            <div className="text-slate-500 text-xs">
                                {user?.role === "admin" ? "Admin" : "Employee"}
                            </div>
                        </div>
                    </div>
                </div>
            </aside>

            {/* Mobile overlay */}
            {sidebarOpen && (
                <div
                    className="fixed inset-0 bg-black/50 z-[1030] lg:hidden"
                    onClick={() => setSidebarOpen(false)}
                />
            )}
        </>
    );
}
