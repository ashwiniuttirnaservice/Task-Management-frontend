"use client";

import AuthGuard from "@/components/AuthGuard";
import Sidebar from "@/components/Sidebar";
import Topbar from "@/components/Topbar";
import TaskModal from "@/components/TaskModal";
import TeamModal from "@/components/TeamModal";
import StatusModal from "@/components/StatusModal";
import ProjectModal from "@/components/ProjectModal";
import ToastStack from "@/components/ToastStack";
import { useAuth } from "@/context/AuthContext";

function ShellInner({ children }) {
    const { isAdmin } = useAuth();
    return (
        <>
            <Sidebar />
            <div className="ml-[260px] min-h-screen flex flex-col max-lg:ml-0">
                <Topbar />
                <main className="flex-1 p-6 max-lg:p-4">{children}</main>
                <footer className="px-6 py-4 text-center text-xs text-text-muted border-t border-border">
                    &copy; 2026 Uttirna-TaskPilot — Internal Team Management System
                </footer>
            </div>
            <StatusModal />
            {isAdmin && <TaskModal />}
            {isAdmin && <TeamModal />}
            {isAdmin && <ProjectModal />}
            <ToastStack />
        </>
    );
}

export default function ClientShell({ children }) {
    return (
        <AuthGuard>
            <ShellInner>{children}</ShellInner>
        </AuthGuard>
    );
}
