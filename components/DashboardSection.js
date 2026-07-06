"use client";

import { useApp } from "@/context/AppContext";
import { computeStats, formatDate, isOverdue, statusClass } from "@/lib/helpers";

const CIRCUMFERENCE = 376.99;

export default function DashboardSection() {
  const { tasks, team, setActiveSection } = useApp();
  const stats = computeStats(tasks);
  const offset = CIRCUMFERENCE - (stats.rate / 100) * CIRCUMFERENCE;

  const teamRows = Object.keys(team)
    .map((name) => {
      const empTasks = tasks.filter((t) => t.employeeName === name);
      return { name, ...computeStats(empTasks) };
    })
    .filter((r) => r.total > 0)
    .sort((a, b) => b.rate - a.rate);

  const recent = [...tasks]
    .sort((a, b) => new Date(b.startDate) - new Date(a.startDate))
    .slice(0, 5);

  return (
    <section className="page-section active">
      {/* Stat cards */}
      <div className="row g-3 stat-row">
        <div className="col-6 col-xl-3">
          <div className="stat-card">
            <div className="stat-icon icon-total"><i className="bi bi-stack"></i></div>
            <div className="stat-info">
              <span className="stat-label">Total Tasks</span>
              <span className="stat-value">{stats.total}</span>
              <span className="stat-trend"><i className="bi bi-graph-up"></i> All assignments</span>
            </div>
          </div>
        </div>
        <div className="col-6 col-xl-3">
          <div className="stat-card">
            <div className="stat-icon icon-completed"><i className="bi bi-check-circle-fill"></i></div>
            <div className="stat-info">
              <span className="stat-label">Completed</span>
              <span className="stat-value">{stats.completed}</span>
              <span className="stat-trend text-success"><i className="bi bi-arrow-up-short"></i> On track</span>
            </div>
          </div>
        </div>
        <div className="col-6 col-xl-3">
          <div className="stat-card">
            <div className="stat-icon icon-pending"><i className="bi bi-hourglass-split"></i></div>
            <div className="stat-info">
              <span className="stat-label">Pending</span>
              <span className="stat-value">{stats.pending}</span>
              <span className="stat-trend text-warning"><i className="bi bi-exclamation-circle"></i> Needs attention</span>
            </div>
          </div>
        </div>
        <div className="col-6 col-xl-3">
          <div className="stat-card">
            <div className="stat-icon icon-progress"><i className="bi bi-arrow-repeat"></i></div>
            <div className="stat-info">
              <span className="stat-label">In Progress</span>
              <span className="stat-value">{stats.inProgress}</span>
              <span className="stat-trend text-info"><i className="bi bi-lightning-fill"></i> Actively worked</span>
            </div>
          </div>
        </div>
      </div>

      {/* Completion ring + team productivity */}
      <div className="row g-3 mt-1">
        <div className="col-lg-4">
          <div className="panel h-100">
            <div className="panel-header"><h2>Completion Rate</h2></div>
            <div className="completion-ring-wrap">
              <svg viewBox="0 0 140 140" className="completion-ring">
                <circle cx="70" cy="70" r="60" className="ring-bg"></circle>
                <circle
                  cx="70" cy="70" r="60" className="ring-fg"
                  style={{ strokeDasharray: CIRCUMFERENCE, strokeDashoffset: offset }}
                ></circle>
              </svg>
              <div className="completion-ring-text">
                <span>{stats.rate}%</span>
                <small>Completed</small>
              </div>
            </div>
            <div className="progress-legend">
              <div><span className="dot dot-completed"></span> Completed <b>{stats.completed}</b></div>
              <div><span className="dot dot-progress"></span> In Progress <b>{stats.inProgress}</b></div>
              <div><span className="dot dot-pending"></span> Pending <b>{stats.pending}</b></div>
            </div>
          </div>
        </div>

        <div className="col-lg-8">
          <div className="panel h-100">
            <div className="panel-header">
              <h2>Team Productivity</h2>
              <span className="panel-hint">Completion % by employee</span>
            </div>
            <div className="team-progress-list">
              {teamRows.length ? (
                teamRows.map((r) => (
                  <div className="team-progress-item" key={r.name}>
                    <div className="tpi-top">
                      <span>{r.name}</span>
                      <b>{r.completed}/{r.total} · {r.rate}%</b>
                    </div>
                    <div className="tpi-bar"><div className="tpi-fill" style={{ width: `${r.rate}%` }}></div></div>
                  </div>
                ))
              ) : (
                <p className="text-muted-sm">No tasks yet — add one to see productivity here.</p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Recent tasks */}
      <div className="row g-3 mt-1">
        <div className="col-12">
          <div className="panel">
            <div className="panel-header">
              <h2>Recent Tasks</h2>
              <a
                href="#"
                className="panel-link"
                onClick={(e) => { e.preventDefault(); setActiveSection("tasks"); }}
              >
                View all <i className="bi bi-arrow-right"></i>
              </a>
            </div>
            <div className="table-responsive">
              <table className="table modern-table">
                <thead>
                  <tr>
                    <th>Task</th><th>Employee</th><th>Priority</th><th>Status</th><th>Deadline</th>
                  </tr>
                </thead>
                <tbody>
                  {recent.length ? (
                    recent.map((t) => (
                      <tr key={t._id}>
                        <td>{t.title}</td>
                        <td>{t.employeeName}</td>
                        <td><span className={`badge-priority priority-${t.priority}`}>{t.priority}</span></td>
                        <td><span className={`badge-status ${statusClass(t.status)}`}>{t.status}</span></td>
                        <td className={isOverdue(t) ? "deadline-overdue" : ""}>{formatDate(t.deadline)}</td>
                      </tr>
                    ))
                  ) : (
                    <tr><td colSpan={5} className="text-center text-muted-sm py-3">No tasks yet.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
