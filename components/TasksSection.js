"use client";

import { useState, useMemo, useTransition, useEffect } from "react";
import { useUI }   from "@/context/UIContext";
import { useAuth } from "@/context/AuthContext";
import { deleteTask, clearAllTasks } from "@/actions/taskActions";
import { formatDate, isOverdue, initials } from "@/lib/helpers";
import { exportTasksToExcel } from "@/lib/excelExport";
import { confirmDelete }      from "@/lib/confirm";
import { Search, RotateCcw, FileSpreadsheet, ChevronUp, ChevronDown, ArrowUpDown, AlertTriangle, RefreshCw, Pencil, Trash2, ClipboardX } from "lucide-react";

const SORT_COLUMNS = [
  { key: "employeeName", label: "Employee"   },
  { key: "title",        label: "Task Title" },
  { key: null,           label: "Project"    },
  { key: "priority",     label: "Priority"   },
  { key: "status",       label: "Status"     },
  { key: "startDate",    label: "Start Date" },
  { key: "deadline",     label: "Deadline"   },
];

const PRIORITY_CLS = {
  High:   "bg-danger-light text-danger",
  Medium: "bg-amber-light text-amber",
  Low:    "bg-teal-light text-teal",
};
const STATUS_CLS = {
  "Pending":     "bg-amber-light text-amber",
  "In Progress": "bg-blue-light text-blue",
  "Completed":   "bg-teal-light text-teal",
};

const selectCls = "rounded-xl border border-border bg-surface text-text-primary text-sm px-3 py-2 focus:outline-none focus:border-primary transition-all";

export default function TasksSection({ initialTasks = [], initialTeam = [] }) {
  const { search, setSearch, openEditModal, setStatusModalTask, showToast, setTeamForModal } = useUI();
  const { isAdmin } = useAuth();
  const [isPending, startTransition] = useTransition();

  const [filterEmployee, setFilterEmployee] = useState("");
  const [filterPriority, setFilterPriority] = useState("");
  const [filterStatus,   setFilterStatus]   = useState("");
  const [sortKey,        setSortKey]        = useState(null);
  const [sortDir,        setSortDir]        = useState(1);

  useEffect(() => {
    const map = {};
    initialTeam.forEach((m) => { map[m.name] = m.projects || []; });
    setTeamForModal(map);
  }, [initialTeam, setTeamForModal]);

  const teamNames = useMemo(() => initialTeam.map((m) => m.name), [initialTeam]);

  const filteredTasks = useMemo(() => {
    const term = (search || "").toLowerCase();
    let list = initialTasks.filter((t) => {
      const matchesSearch =
        !term ||
        t.title.toLowerCase().includes(term) ||
        t.employeeName.toLowerCase().includes(term) ||
        (t.projectName || "").toLowerCase().includes(term) ||
        t.description.toLowerCase().includes(term);
      return matchesSearch &&
        (!filterEmployee || t.employeeName === filterEmployee) &&
        (!filterPriority || t.priority     === filterPriority) &&
        (!filterStatus   || t.status       === filterStatus);
    });
    if (sortKey) {
      list = [...list].sort((a, b) => {
        let va = a[sortKey], vb = b[sortKey];
        if (sortKey === "startDate" || sortKey === "deadline") { va = new Date(va); vb = new Date(vb); }
        else { va = (va || "").toString().toLowerCase(); vb = (vb || "").toString().toLowerCase(); }
        return va < vb ? -sortDir : va > vb ? sortDir : 0;
      });
    }
    return list;
  }, [initialTasks, search, filterEmployee, filterPriority, filterStatus, sortKey, sortDir]);

  function toggleSort(key) {
    if (sortKey === key) setSortDir((d) => d * -1);
    else { setSortKey(key); setSortDir(1); }
  }

  function resetFilters() {
    setSearch(""); setFilterEmployee(""); setFilterPriority(""); setFilterStatus(""); setSortKey(null); setSortDir(1);
  }

  function handleExport() {
    if (!filteredTasks.length) { showToast("No tasks to export.", "info"); return; }
    exportTasksToExcel(filteredTasks, `TaskPilot_Tasks_${new Date().toISOString().split("T")[0]}.xlsx`, "Tasks");
    showToast("Tasks exported to Excel.");
  }

  async function handleDelete(task) {
    const confirmed = await confirmDelete({ title: "Delete this task?", text: `"${task.title}" will be permanently removed.` });
    if (!confirmed) return;
    startTransition(async () => {
      const result = await deleteTask(task._id);
      if (result.error) showToast(result.error, "danger");
      else showToast("Task deleted.", "danger");
    });
  }

  return (
    <section>
      <div className="bg-surface border border-border rounded-2xl shadow-sm p-5">

        {/* Header + filters */}
        <div className="flex flex-wrap items-center gap-3 mb-5">
          <h2 className="text-base font-semibold text-text-primary font-display mr-auto">All Tasks</h2>

          {/* Search */}
          <div className="flex items-center gap-2 bg-surface border border-border rounded-xl px-3 py-2 focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20 transition-all min-w-[200px]">
            <Search size={14} className="text-text-muted shrink-0" />
            <input
              type="text"
              placeholder="Search by title, employee..."
              value={search || ""}
              onChange={(e) => setSearch(e.target.value)}
              className="border-none bg-transparent outline-none w-full text-sm text-text-primary placeholder:text-text-muted"
            />
          </div>

          <select className={selectCls} value={filterEmployee} onChange={(e) => setFilterEmployee(e.target.value)}>
            <option value="">All Employees</option>
            {teamNames.map((name) => <option key={name} value={name}>{name}</option>)}
          </select>

          <select className={selectCls} value={filterPriority} onChange={(e) => setFilterPriority(e.target.value)}>
            <option value="">All Priority</option>
            <option value="High">High</option>
            <option value="Medium">Medium</option>
            <option value="Low">Low</option>
          </select>

          <select className={selectCls} value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}>
            <option value="">All Status</option>
            <option value="Pending">Pending</option>
            <option value="In Progress">In Progress</option>
            <option value="Completed">Completed</option>
          </select>

          <button
            onClick={resetFilters}
            title="Reset filters"
            className="w-9 h-9 rounded-xl border border-border bg-surface flex items-center justify-center text-text-secondary hover:bg-primary-light hover:text-primary hover:border-primary transition-colors"
          >
            <RotateCcw size={15} />
          </button>

          <button
            onClick={handleExport}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-teal to-teal-500 text-white text-sm font-semibold hover:-translate-y-px transition-all"
          >
            <FileSpreadsheet size={15} />
            <span className="hidden md:inline">Export Excel</span>
          </button>
        </div>

        {/* Table */}
        <div className={`overflow-x-auto rounded-xl border border-border ${isPending ? "opacity-60 pointer-events-none" : ""}`}>
          <table className="w-full text-sm text-text-primary">
            <thead>
              <tr className="border-b border-border">
                {SORT_COLUMNS.map((col) => (
                  <th
                    key={col.label}
                    onClick={col.key ? () => toggleSort(col.key) : undefined}
                    className={`px-3 py-2.5 text-left text-xs font-semibold text-text-secondary uppercase tracking-wide whitespace-nowrap ${col.key ? "cursor-pointer select-none hover:text-primary" : ""}`}
                  >
                    {col.label}
                    {col.key && (
                      sortKey === col.key
                        ? sortDir === 1 ? <ChevronUp size={10} className="inline ml-1" /> : <ChevronDown size={10} className="inline ml-1" />
                        : <ArrowUpDown size={10} className="inline ml-1 opacity-40" />
                    )}
                  </th>
                ))}
                <th className="px-3 py-2.5 text-right text-xs font-semibold text-text-secondary uppercase tracking-wide">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredTasks.map((t) => (
                <tr key={t._id} className="border-b border-border last:border-0 hover:bg-surface transition-colors">
                  <td className="px-3 py-3">
                    <div className="flex items-center gap-2">
                      <span className="w-7 h-7 rounded-full bg-primary-light text-primary flex items-center justify-center text-[0.68rem] font-bold shrink-0">
                        {initials(t.employeeName)}
                      </span>
                      <span className="text-text-primary">{t.employeeName}</span>
                    </div>
                  </td>
                  <td className="px-3 py-3">
                    <div className="font-semibold text-text-primary">{t.title}</div>
                    <div className="text-xs text-text-muted mt-0.5">
                      {(t.description || "").slice(0, 60)}{t.description.length > 60 ? "…" : ""}
                    </div>
                  </td>
                  <td className="px-3 py-3 text-text-secondary">{t.projectName || "—"}</td>
                  <td className="px-3 py-3">
                    <span className={`inline-block text-xs font-semibold px-2.5 py-1 rounded-full ${PRIORITY_CLS[t.priority] ?? ""}`}>{t.priority}</span>
                  </td>
                  <td className="px-3 py-3">
                    <span className={`inline-block text-xs font-semibold px-2.5 py-1 rounded-full ${STATUS_CLS[t.status] ?? ""}`}>{t.status}</span>
                  </td>
                  <td className="px-3 py-3 text-text-secondary whitespace-nowrap">
                    {formatDate(t.startDate)}
                    {t.startTime && <div className="text-xs text-text-muted">{t.startTime}</div>}
                  </td>
                  <td className={`px-3 py-3 whitespace-nowrap ${isOverdue(t) ? "text-danger font-semibold" : "text-text-secondary"}`}>
                    {formatDate(t.deadline)}
                    {isOverdue(t) && <AlertTriangle size={11} className="inline ml-1" />}
                    {t.endTime && <div className="text-xs text-text-muted">{t.endTime}</div>}
                  </td>
                  <td className="px-3 py-3">
                    <div className="flex items-center justify-end gap-1">
                      <button
                        onClick={() => setStatusModalTask(t)}
                        title="Update status"
                        className="w-7 h-7 rounded-lg border border-border bg-surface flex items-center justify-center text-text-muted hover:bg-blue-light hover:text-blue hover:border-blue transition-colors"
                      >
                        <RefreshCw size={12} />
                      </button>
                      <button
                        onClick={() => openEditModal(t)}
                        title="Edit task"
                        className="w-7 h-7 rounded-lg border border-border bg-surface flex items-center justify-center text-text-muted hover:bg-primary-light hover:text-primary hover:border-primary transition-colors"
                      >
                        <Pencil size={12} />
                      </button>
                      {isAdmin && (
                        <button
                          onClick={() => handleDelete(t)}
                          title="Delete task"
                          className="w-7 h-7 rounded-lg border border-border bg-surface flex items-center justify-center text-text-muted hover:bg-danger-light hover:text-danger hover:border-danger transition-colors"
                        >
                          <Trash2 size={12} />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {!filteredTasks.length && (
          <div className="text-center py-12">
            <ClipboardX size={36} className="text-text-muted opacity-40 mx-auto mb-3" />
            <p className="text-sm text-text-muted">No tasks found. Try adjusting filters or add a new task.</p>
          </div>
        )}

      </div>
    </section>
  );
}
