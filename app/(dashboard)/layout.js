"use client";

import AuthGuard from "@/components/AuthGuard";
import Sidebar from "@/components/Sidebar";
import Topbar from "@/components/Topbar";
import TaskModal from "@/components/TaskModal";
import TeamModal from "@/components/TeamModal";
import StatusModal from "@/components/StatusModal";
import ToastStack from "@/components/ToastStack";

export default function DashboardLayout({ children }) {
  return (
    <AuthGuard>
      <Sidebar />
      <div className="main-wrapper">
        <Topbar />
        <main className="content-area">
          {children}
        </main>
        <footer className="app-footer">
          <span>&copy; 2026 TaskPilot — Internal Team Management System</span>
        </footer>
      </div>
      <TaskModal />
      <TeamModal />
      <StatusModal />
      <ToastStack />
    </AuthGuard>
  );
}
