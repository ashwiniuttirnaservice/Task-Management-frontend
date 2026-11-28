"use client";

import { useState, useMemo } from "react";
import { useApp } from "@/context/AppContext";
import { initials } from "@/lib/helpers";
import { confirmDelete } from "@/lib/confirm";

const POSITION_LABELS = { intern: "Intern", frontend: "Frontend", backend: "Backend", fullStack: "Full Stack" };
const ALL = "all";

export default function TeamSection() {
  const { teamList, tasks, openAddMemberModal, openEditMemberModal, removeTeamMember, isAdmin } = useApp();

  const [tab,            setTab]            = useState("active");
  const [search,         setSearch]         = useState("");
  const [filterRole,     setFilterRole]     = useState(ALL);
  const [filterPosition, setFilterPosition] = useState(ALL);

  async function handleDelete(member) {
    const confirmed = await confirmDelete({
      title: "Delete this team member?",
      text:  `"${member.name}" will be permanently removed.`,
    });
    if (confirmed) await removeTeamMember(member._id);
  }

  const filtered = useMemo(() => {
    const term = search.toLowerCase();
    return teamList.filter((m) => {
      const matchesTab      = tab === "active" ? m.isActive !== false : m.isActive === false;
      const matchesRole     = filterRole     === ALL || m.role     === filterRole;
      const matchesPosition = filterPosition === ALL || m.position === filterPosition;
      const matchesSearch   = !term ||
        m.name.toLowerCase().includes(term) ||
        (m.workingEmail  || "").toLowerCase().includes(term) ||
        (m.personalEmail || "").toLowerCase().includes(term) ||
        (m.projects      || []).some((p) => p.toLowerCase().includes(term));
      return matchesTab && matchesRole && matchesPosition && matchesSearch;
    });
  }, [teamList, tab, search, filterRole, filterPosition]);

  const activeCount   = teamList.filter((m) => m.isActive !== false).length;
  const inactiveCount = teamList.filter((m) => m.isActive === false).length;

  function clearFilters() {
    setSearch(""); setFilterRole(ALL); setFilterPosition(ALL);
  }

  const hasFilters = search || filterRole !== ALL || filterPosition !== ALL;

  return (
    <section className="page-section active">
      <div className="panel">
        <div className="panel-header filters-header">
          <div>
            <h2>Team Members &amp; Assigned Projects</h2>
            <span className="panel-hint">Reference list used across the dashboard</span>
          </div>
          {isAdmin && (
            <button className="btn btn-primary-modern" onClick={openAddMemberModal}>
              <i className="bi bi-person-plus-fill"></i> Add Member
            </button>
          )}
        </div>

        {/* Tabs */}
        <div className="d-flex gap-2 mb-3" style={{ borderBottom: "1px solid var(--border-color)" }}>
          {[
            { key: "active",   label: "Active",   count: activeCount },
            { key: "inactive", label: "Inactive", count: inactiveCount },
          ].map(({ key, label, count }) => (
            <button
              key={key}
              onClick={() => setTab(key)}
              className="btn btn-sm"
              style={{
                borderBottom: tab === key ? "2px solid var(--accent)" : "2px solid transparent",
                borderRadius: 0,
                fontWeight: tab === key ? 600 : 400,
                color: tab === key ? "var(--accent)" : "var(--text-muted)",
                background: "none",
                paddingBottom: "0.5rem",
              }}
            >
              {label}
              <span className="badge ms-1" style={{ background: tab === key ? "var(--accent)" : "var(--border-color)", color: tab === key ? "#fff" : "var(--text-muted)", fontSize: "0.7rem" }}>
                {count}
              </span>
            </button>
          ))}
        </div>

        {/* Search + Filters */}
        <div className="row g-2 mb-3">
          <div className="col-md-4">
            <div className="input-group input-group-sm">
              <span className="input-group-text"><i className="bi bi-search"></i></span>
              <input
                type="text" className="form-control"
                placeholder="Search name, email, project…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              {search && (
                <button className="btn btn-outline-secondary" onClick={() => setSearch("")}>
                  <i className="bi bi-x"></i>
                </button>
              )}
            </div>
          </div>

          <div className="col-auto">
            <select className="form-select form-select-sm" value={filterRole} onChange={(e) => setFilterRole(e.target.value)}>
              <option value={ALL}>All Roles</option>
              <option value="employee">Employee</option>
              <option value="admin">Admin</option>
            </select>
          </div>

          <div className="col-auto">
            <select className="form-select form-select-sm" value={filterPosition} onChange={(e) => setFilterPosition(e.target.value)}>
              <option value={ALL}>All Positions</option>
              {Object.entries(POSITION_LABELS).map(([k, v]) => (
                <option key={k} value={k}>{v}</option>
              ))}
            </select>
          </div>

          {hasFilters && (
            <div className="col-auto">
              <button className="btn btn-sm btn-outline-modern" onClick={clearFilters}>
                <i className="bi bi-x-circle"></i> Clear
              </button>
            </div>
          )}
        </div>

        {/* Cards */}
        <div className="row g-3">
          {filtered.map((member) => {
            const empTasks = tasks.filter((t) => t.employeeName === member.name);
            return (
              <div className="col-sm-6 col-lg-4" key={member._id}>
                <div className={`team-member-card ${member.isActive === false ? "opacity-60" : ""}`}>
                  <div className="tmc-head">
                    <div className="tmc-avatar" style={member.isActive === false ? { filter: "grayscale(1)" } : {}}>
                      {initials(member.name)}
                    </div>
                    <div className="tmc-info">
                      <div className="tmc-name">
                        {member.name}
                        {member.isActive === false && (
                          <span className="badge ms-1 bg-secondary" style={{ fontSize: "0.62rem" }}>Inactive</span>
                        )}
                      </div>
                      <div className="tmc-meta">
                        {POSITION_LABELS[member.position] || member.position}
                        {member.role === "admin" && (
                          <span className="badge ms-1 bg-warning text-dark" style={{ fontSize: "0.65rem" }}>Admin</span>
                        )}
                      </div>
                      <div className="tmc-count">{empTasks.length} task{empTasks.length !== 1 ? "s" : ""} assigned</div>
                    </div>
                    {isAdmin && (
                      <div className="tmc-actions">
                        <button className="action-btn edit" title="Edit member" onClick={() => openEditMemberModal(member)}>
                          <i className="bi bi-pencil-fill"></i>
                        </button>
                        <button className="action-btn delete" title="Delete member" onClick={() => handleDelete(member)}>
                          <i className="bi bi-trash3-fill"></i>
                        </button>
                      </div>
                    )}
                  </div>

                  {member.workingEmail && (
                    <div className="tmc-email">
                      <i className="bi bi-envelope-fill"></i> {member.workingEmail}
                    </div>
                  )}

                  <div className="tmc-projects">
                    {(member.projects || []).map((p) => <span key={p}>{p}</span>)}
                    {!(member.projects || []).length && <span className="text-muted-sm">No projects assigned</span>}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {!filtered.length && (
          <div className="empty-state">
            <i className="bi bi-people"></i>
            <p>
              {hasFilters
                ? "No members match your filters."
                : tab === "active"
                  ? "No active members yet. Add one to get started."
                  : "No inactive members."}
            </p>
            {hasFilters && (
              <button className="btn btn-sm btn-outline-modern mt-2" onClick={clearFilters}>Clear filters</button>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
