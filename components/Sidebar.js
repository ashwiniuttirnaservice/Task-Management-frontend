"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useApp } from "@/context/AppContext";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Dashboard",       icon: "bi-grid-1x2-fill"      },
  { href: "/tasks",     label: "Task Management", icon: "bi-list-check"          },
  { href: "/reports",   label: "Reports",         icon: "bi-bar-chart-line-fill" },
  { href: "/members",   label: "Team Members",    icon: "bi-people-fill"         },
];

export default function Sidebar() {
  const { sidebarOpen, setSidebarOpen, clearAllTasks, isAdmin, user } = useApp();
  const pathname = usePathname();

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
          <span className="brand-mark"><i className="bi bi-kanban-fill"></i></span>
          <span className="brand-text">TaskPilot</span>
        </div>

        <nav className="sidebar-nav">
          <span className="nav-label">Workspace</span>
          {NAV_ITEMS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`nav-link ${pathname.startsWith(item.href) ? "active" : ""}`}
              onClick={() => setSidebarOpen(false)}
            >
              <i className={`bi ${item.icon}`}></i>
              <span>{item.label}</span>
            </Link>
          ))}

          {isAdmin && (
            <>
              <span className="nav-label">System</span>
              <a href="#" className="nav-link" onClick={handleClearData}>
                <i className="bi bi-trash3-fill"></i>
                <span>Clear All Data</span>
              </a>
            </>
          )}
        </nav>

        <div className="sidebar-footer">
          <div className="tl-card">
            <div className="tl-avatar">
              {user?.name?.charAt(0)?.toUpperCase() ?? "U"}
            </div>
            <div>
              <div className="tl-name">{user?.name ?? "—"}</div>
              <div className="tl-role">{user?.role === "admin" ? "Admin" : "Employee"}</div>
            </div>
          </div>
        </div>
      </aside>

      <div
        className={`sidebar-overlay ${sidebarOpen ? "show" : ""}`}
        onClick={() => setSidebarOpen(false)}
      />
    </>
  );
}
