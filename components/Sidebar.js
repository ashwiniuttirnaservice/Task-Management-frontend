"use client";

import { useApp } from "@/context/AppContext";

const NAV_ITEMS = [
  { key: "dashboard", label: "Dashboard", icon: "bi-grid-1x2-fill" },
  { key: "tasks", label: "Task Management", icon: "bi-list-check" },
  { key: "reports", label: "Reports", icon: "bi-bar-chart-line-fill" },
  { key: "team", label: "Team & Projects", icon: "bi-people-fill" }
];

export default function Sidebar() {
  const { activeSection, setActiveSection, sidebarOpen, setSidebarOpen, clearAllTasks } = useApp();

  function goTo(section) {
    setActiveSection(section);
    setSidebarOpen(false);
  }

  function handleClearData(e) {
    e.preventDefault();
    if (confirm("This will permanently delete all tasks from the database. Continue?")) {
      clearAllTasks();
    }
  }

  return (
    <>
      <aside className={`sidebar ${sidebarOpen ? "open" : ""}`}>
        <div className="sidebar-brand">
          <span className="brand-mark">
            <i className="bi bi-kanban-fill"></i>
          </span>
          <span className="brand-text">TaskPilot</span>
        </div>

        <nav className="sidebar-nav">
          <span className="nav-label">Workspace</span>
          {NAV_ITEMS.map((item) => (
            <a
              key={item.key}
              href="#"
              className={`nav-link ${activeSection === item.key ? "active" : ""}`}
              onClick={(e) => {
                e.preventDefault();
                goTo(item.key);
              }}
            >
              <i className={`bi ${item.icon}`}></i>
              <span>{item.label}</span>
            </a>
          ))}

          <span className="nav-label">System</span>
          <a href="#" className="nav-link" onClick={handleClearData}>
            <i className="bi bi-trash3-fill"></i>
            <span>Clear All Data</span>
          </a>
        </nav>

        <div className="sidebar-footer">
          <div className="tl-card">
            <div className="tl-avatar">TL</div>
            <div>
              <div className="tl-name">Team Lead</div>
              <div className="tl-role">Project Manager</div>
            </div>
          </div>
        </div>
      </aside>

      <div
        className={`sidebar-overlay ${sidebarOpen ? "show" : ""}`}
        onClick={() => setSidebarOpen(false)}
      ></div>
    </>
  );
}
