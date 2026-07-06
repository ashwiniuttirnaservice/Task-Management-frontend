"use client";

import { useApp } from "@/context/AppContext";
import Sidebar from "./Sidebar";
import Topbar from "./Topbar";
import DashboardSection from "./DashboardSection";
import TasksSection from "./TasksSection";
import ReportsSection from "./ReportsSection";
import TeamSection from "./TeamSection";
import TaskModal from "./TaskModal";
import TeamModal from "./TeamModal";
import StatusModal from "./StatusModal";
import ToastStack from "./ToastStack";

const SECTIONS = {
  dashboard: DashboardSection,
  tasks: TasksSection,
  reports: ReportsSection,
  team: TeamSection
};

export default function DashboardShell() {
  const { activeSection, loading, error } = useApp();
  const ActiveSection = SECTIONS[activeSection];

  return (
    <>
      <Sidebar />

      <div className="main-wrapper">
        <Topbar />

        <main className="content-area">
          {loading ? (
            <div className="panel text-center py-5">
              <i className="bi bi-arrow-repeat" style={{ fontSize: "1.6rem" }}></i>
              <p className="text-muted-sm mt-2 mb-0">Loading tasks from the server...</p>
            </div>
          ) : error ? (
            <div className="panel text-center py-5">
              <i className="bi bi-wifi-off text-danger" style={{ fontSize: "1.6rem" }}></i>
              <p className="text-muted-sm mt-2 mb-0">
                Couldn&apos;t reach the API. Make sure the backend is running and
                <code> NEXT_PUBLIC_API_URL</code> is set correctly.
              </p>
            </div>
          ) : (
            <ActiveSection />
          )}
        </main>

        <footer className="app-footer">
          <span>&copy; 2026 TaskPilot — Internal Team Management System</span>
        </footer>
      </div>

      <TaskModal />
      <TeamModal />
      <StatusModal />
      <ToastStack />
    </>
  );
}
