"use client";

import { useApp } from "@/context/AppContext";
import { formatDate, isOverdue, statusClass, initials } from "@/lib/helpers";
import { exportTasksToExcel } from "@/lib/excelExport";
import { confirmDelete } from "@/lib/confirm";

const SORT_COLUMNS = [
  { key: "employeeName", label: "Employee" },
  { key: "title", label: "Task Title" },
  { key: null, label: "Project" },
  { key: "priority", label: "Priority" },
  { key: "status", label: "Status" },
  { key: "startDate", label: "Start Date" },
  { key: "deadline", label: "Deadline" }
];

export default function TasksSection() {
  const {
    team, filteredTasks,
    search, setSearch,
    filterEmployee, setFilterEmployee,
    filterPriority, setFilterPriority,
    filterStatus, setFilterStatus,
    sortKey, sortDir, toggleSort, resetFilters,
    openEditModal, setStatusModalTaskId, removeTask,
    showToast
  } = useApp();

  function handleExport() {
    if (!filteredTasks.length) {
      showToast("No tasks to export.", "info");
      return;
    }
    exportTasksToExcel(filteredTasks, `TaskPilot_Tasks_${new Date().toISOString().split("T")[0]}.xlsx`, "Tasks");
    showToast("Tasks exported to Excel.");
  }

  async function handleDelete(task) {
    const confirmed = await confirmDelete({
      title: "Delete this task?",
      text: `"${task.title}" will be permanently removed.`
    });
    if (confirmed) await removeTask(task._id);
  }

  return (
    <section className="page-section active">
      <div className="panel">
        <div className="panel-header filters-header">
          <h2>All Tasks</h2>
          <div className="filters-bar">
            <div className="search-box">
              <i className="bi bi-search"></i>
              <input
                type="text"
                placeholder="Search by title, employee..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <select className="form-select filter-select" value={filterEmployee} onChange={(e) => setFilterEmployee(e.target.value)}>
              <option value="">All Employees</option>
              {Object.keys(team).map((name) => (
                <option key={name} value={name}>{name}</option>
              ))}
            </select>

            <select className="form-select filter-select" value={filterPriority} onChange={(e) => setFilterPriority(e.target.value)}>
              <option value="">All Priority</option>
              <option value="High">High</option>
              <option value="Medium">Medium</option>
              <option value="Low">Low</option>
            </select>

            <select className="form-select filter-select" value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}>
              <option value="">All Status</option>
              <option value="Pending">Pending</option>
              <option value="In Progress">In Progress</option>
              <option value="Completed">Completed</option>
            </select>

            <button className="btn btn-outline-modern" title="Reset filters" onClick={resetFilters}>
              <i className="bi bi-arrow-counterclockwise"></i>
            </button>

            <button className="btn btn-success-modern" onClick={handleExport}>
              <i className="bi bi-file-earmark-excel-fill"></i>
              <span className="d-none d-md-inline"> Export Excel</span>
            </button>
          </div>
        </div>

        <div className="table-responsive">
          <table className="table modern-table">
            <thead>
              <tr>
                {SORT_COLUMNS.map((col) => (
                  <th
                    key={col.label}
                    data-sort={col.key || undefined}
                    onClick={col.key ? () => toggleSort(col.key) : undefined}
                    style={col.key ? { cursor: "pointer" } : undefined}
                  >
                    {col.label} {col.key && <i className="bi bi-arrow-down-up"></i>}
                    {sortKey === col.key && col.key && (
                      <i className={`bi ${sortDir === 1 ? "bi-caret-up-fill" : "bi-caret-down-fill"} ms-1`}></i>
                    )}
                  </th>
                ))}
                <th className="text-end">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredTasks.map((t) => (
                <tr key={t._id}>
                  <td>
                    <div className="emp-cell">
                      <span className="emp-dot">{initials(t.employeeName)}</span>
                      <span>{t.employeeName}</span>
                    </div>
                  </td>
                  <td>
                    <div className="fw-semibold">{t.title}</div>
                    <div className="text-muted-sm">
                      {(t.description || "").slice(0, 60)}{t.description.length > 60 ? "…" : ""}
                    </div>
                  </td>
                  <td>{t.projectName || "—"}</td>
                  <td><span className={`badge-priority priority-${t.priority}`}>{t.priority}</span></td>
                  <td><span className={`badge-status ${statusClass(t.status)}`}>{t.status}</span></td>
                  <td>
                    {formatDate(t.startDate)}
                    {t.startTime && <div className="text-muted-sm">{t.startTime}</div>}
                  </td>
                  <td className={isOverdue(t) ? "deadline-overdue" : ""}>
                    {formatDate(t.deadline)}{isOverdue(t) && <i className="bi bi-exclamation-triangle-fill ms-1"></i>}
                    {t.endTime && <div className="text-muted-sm">{t.endTime}</div>}
                  </td>
                  <td>
                    <div className="row-actions">
                      <button className="action-btn status" title="Update status" onClick={() => setStatusModalTaskId(t._id)}>
                        <i className="bi bi-arrow-repeat"></i>
                      </button>
                      <button className="action-btn edit" title="Edit task" onClick={() => openEditModal(t)}>
                        <i className="bi bi-pencil-fill"></i>
                      </button>
                      <button className="action-btn delete" title="Delete task" onClick={() => handleDelete(t)}>
                        <i className="bi bi-trash3-fill"></i>
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {!filteredTasks.length && (
          <div className="empty-state">
            <i className="bi bi-clipboard-x"></i>
            <p>No tasks found. Try adjusting filters or add a new task.</p>
          </div>
        )}
      </div>
    </section>
  );
}
