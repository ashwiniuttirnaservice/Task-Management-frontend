"use client";

import { useRouter, usePathname } from "next/navigation";
import { useApp } from "@/context/AppContext";

const SECTION_TITLES = {
  "/dashboard": ["Dashboard Overview",  "Track your team's work, deadlines and daily progress"],
  "/tasks":     ["Task Management",     "Add, edit, filter and track every assigned task"],
  "/reports":   ["Team Reports",        "Daily and weekly productivity summaries"],
  "/members":   ["Team Members",        "Everyone on the team and what they're working on"],
};

export default function Topbar() {
  const {
    setSidebarOpen,
    theme, setTheme,
    search, setSearch,
    openAddModal,
    isAdmin, user, logout,
  } = useApp();

  const pathname = usePathname();
  const router   = useRouter();

  const [title, subtitle] = SECTION_TITLES[pathname] ?? ["TaskPilot", ""];

  function handleGlobalSearch(e) {
    setSearch(e.target.value);
    router.push("/tasks");
  }

  function toggleTheme() {
    setTheme(theme === "dark" ? "light" : "dark");
  }

  return (
    <header className="topbar">
      <button className="icon-btn d-lg-none" aria-label="Toggle menu" onClick={() => setSidebarOpen(true)}>
        <i className="bi bi-list"></i>
      </button>

      <div className="topbar-title">
        <h1>{title}</h1>
        <p>{subtitle}</p>
      </div>

      <div className="topbar-actions">
        <div className="search-box d-none d-md-flex">
          <i className="bi bi-search"></i>
          <input
            type="text"
            placeholder="Search tasks, employees..."
            value={search}
            onChange={handleGlobalSearch}
          />
        </div>

        <button className="icon-btn" title="Toggle dark mode" aria-label="Toggle dark mode" onClick={toggleTheme}>
          <i className={`bi ${theme === "dark" ? "bi-sun-fill" : "bi-moon-stars-fill"}`}></i>
        </button>

        {isAdmin && (
          <button className="btn btn-primary-modern" onClick={openAddModal}>
            <i className="bi bi-plus-lg"></i>
            <span className="d-none d-sm-inline"> Add Task</span>
          </button>
        )}

        <div className="dropdown">
          <button className="icon-btn" title={user?.name} data-bs-toggle="dropdown">
            <i className="bi bi-person-circle"></i>
          </button>
          <ul className="dropdown-menu dropdown-menu-end">
            <li><span className="dropdown-item-text fw-semibold">{user?.name}</span></li>
            <li><span className="dropdown-item-text text-muted-sm" style={{ fontSize: "0.78rem" }}>{user?.workingEmail}</span></li>
            <li><hr className="dropdown-divider" /></li>
            <li>
              <button className="dropdown-item text-danger" onClick={logout}>
                <i className="bi bi-box-arrow-right me-1"></i> Sign Out
              </button>
            </li>
          </ul>
        </div>
      </div>
    </header>
  );
}
