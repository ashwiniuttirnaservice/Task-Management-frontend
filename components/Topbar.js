"use client";

import { useState, useRef, useEffect } from "react";
import { useRouter, usePathname } from "next/navigation";
import { useUI } from "@/context/UIContext";
import { useAuth } from "@/context/AuthContext";
import Link from "next/link";
import { Menu, Search, Plus, UserCircle, LogOut, ListChecks } from "lucide-react";

const SECTION_TITLES = {
    "/dashboard": ["Dashboard Overview", "Track your team's work, deadlines and daily progress"],
    "/tasks": ["Task Management", "Add, edit, filter and track every assigned task"],
    "/reports": ["Team Reports", "Daily and weekly productivity summaries"],
    "/members": ["Team Members", "Everyone on the team and what they're working on"],
    "/projects": ["Projects", "Manage projects and their linked resources"],
    "/my-tasks": ["My Tasks", "Your assigned tasks — today, upcoming, and past"],
    "/profile": ["My Profile", "Your account details and project assignments"],
};

export default function Topbar() {
    const { setSidebarOpen, search, setSearch, openAddModal } = useUI();
    const { isAdmin, user, logout } = useAuth();
    const [dropdownOpen, setDropdownOpen] = useState(false);
    const dropdownRef = useRef(null);

    const pathname = usePathname();
    const router = useRouter();
    const [title, subtitle] =
        SECTION_TITLES[pathname] ??
        (pathname.startsWith("/projects/")
            ? ["Project", "Modules and tasks"]
            : ["TaskPilot", ""]);

    // Close dropdown on outside click
    useEffect(() => {
        function handler(e) {
            if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
                setDropdownOpen(false);
            }
        }
        document.addEventListener("mousedown", handler);
        return () => document.removeEventListener("mousedown", handler);
    }, []);

    const navDebounceRef = useRef(null);

    function handleGlobalSearch(e) {
        const val = e.target.value;
        setSearch(val);
        // Navigate to /tasks once, debounced — no push on every keystroke
        clearTimeout(navDebounceRef.current);
        navDebounceRef.current = setTimeout(() => {
            if (pathname !== "/tasks") router.push("/tasks");
        }, 400);
    }

    return (
        <header className="sticky top-0 z-[1020] flex items-center gap-4 px-6 py-3.5 border-b border-border bg-surface/90 backdrop-blur-md max-lg:px-4">
            {/* Mobile hamburger */}
            <button
                className="lg:hidden w-9 h-9 rounded-xl border border-border bg-surface flex items-center justify-center text-text-secondary hover:bg-primary-light hover:text-primary hover:border-primary transition-colors"
                aria-label="Toggle menu"
                onClick={() => setSidebarOpen(true)}
            >
                <Menu size={18} />
            </button>

            {/* Title */}
            <div className="flex flex-col min-w-0">
                <h1 className="text-base font-semibold text-text-primary leading-none font-display truncate">
                    {title}
                </h1>
                {subtitle && (
                    <p className="text-xs text-text-secondary mt-0.5 max-sm:hidden">{subtitle}</p>
                )}
            </div>

            {/* Right actions */}
            <div className="ml-auto flex items-center gap-2">
                {/* Search */}

                {/* Quick link to the task list */}
                {(() => {
                    const href = isAdmin ? "/tasks" : "/my-tasks";
                    const active = pathname === href;
                    return (
                        <Link
                            href={href}
                            title={isAdmin ? "All tasks" : "My tasks"}
                            aria-label={isAdmin ? "Open task list" : "Open my tasks"}
                            data-testid="topbar-tasks-link"
                            className={`w-9 h-9 rounded-xl border flex items-center justify-center transition-colors ${
                                active
                                    ? "border-primary bg-primary-light text-primary"
                                    : "border-border bg-surface text-text-secondary hover:bg-primary-light hover:text-primary hover:border-primary"
                            }`}
                        >
                            <ListChecks size={18} />
                        </Link>
                    );
                })()}

                {/* Add Task button (admin) */}
                {isAdmin && (
                    <button
                        onClick={openAddModal}
                        className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-primary to-primary-dark text-white text-sm font-semibold shadow-[0_4px_12px_rgba(79,70,229,.3)] hover:-translate-y-px hover:shadow-[0_8px_18px_rgba(79,70,229,.4)] transition-all"
                    >
                        <Plus size={16} />
                        <span className="hidden sm:inline">Add Task</span>
                    </button>
                )}

                {/* User dropdown */}
                <div className="relative" ref={dropdownRef}>
                    <button
                        onClick={() => setDropdownOpen((v) => !v)}
                        title={user?.name}
                        className="w-9 h-9 rounded-xl border border-border bg-surface flex items-center justify-center text-text-secondary hover:bg-primary-light hover:text-primary hover:border-primary transition-colors"
                    >
                        <UserCircle size={18} />
                    </button>

                    {dropdownOpen && (
                        <div className="absolute right-0 top-full mt-1.5 w-52 bg-surface border border-border rounded-xl shadow-md py-1 z-50">
                            <div className="px-4 py-2">
                                <p className="text-sm font-semibold text-text-primary truncate">
                                    {user?.name}
                                </p>
                                <p className="text-xs text-text-muted truncate">
                                    {user?.workingEmail}
                                </p>
                            </div>
                            <div className="border-t border-border my-1" />
                            <button
                                onClick={() => {
                                    setDropdownOpen(false);
                                    logout();
                                }}
                                className="w-full text-left px-4 py-2 text-sm text-danger hover:bg-danger-light flex items-center gap-2 transition-colors"
                            >
                                <LogOut size={14} /> Sign Out
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </header>
    );
}
