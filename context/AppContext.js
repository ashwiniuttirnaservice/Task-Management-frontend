"use client";

import { createContext, useContext, useState, useEffect, useCallback, useMemo } from "react";
import { api } from "@/lib/api";
import { computeStats, todayISO } from "@/lib/helpers";
import { notify } from "@/lib/confirm";

const AppContext = createContext(null);

export function AppProvider({ children }) {
  // ---- Data ----
  const [tasks, setTasks] = useState([]);
  const [teamList, setTeamList] = useState([]); // [{ _id, name, projects }]
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // employeeName -> [projects], derived for the many places that key off name
  const team = useMemo(() => {
    const obj = {};
    teamList.forEach((m) => {
      obj[m.name] = m.projects;
    });
    return obj;
  }, [teamList]);

  // ---- Theme ----
  const [theme, setTheme] = useState("light");

  // ---- Navigation ----
  const [activeSection, setActiveSection] = useState("dashboard");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // ---- Tasks section: filters / sort ----
  const [search, setSearch] = useState("");
  const [filterEmployee, setFilterEmployee] = useState("");
  const [filterPriority, setFilterPriority] = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const [sortKey, setSortKey] = useState(null);
  const [sortDir, setSortDir] = useState(1);

  // ---- Reports ----
  const [reportMode, setReportMode] = useState("daily");
  const [reportData, setReportData] = useState({ data: [], stats: computeStats([]) });

  // ---- Modals ----
  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null); // null = "add" mode
  const [statusModalTaskId, setStatusModalTaskId] = useState(null);

  const [teamModalOpen, setTeamModalOpen] = useState(false);
  const [editingMember, setEditingMember] = useState(null); // null = "add" mode

  // ---- Toasts ----
  const [toasts, setToasts] = useState([]);

  const showToast = useCallback((message, type = "success") => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 2800);
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  /* ------------------------------------------------------------------
     Initial load: theme preference + tasks + team roster from the API
     ------------------------------------------------------------------ */
  useEffect(() => {
    const savedTheme = localStorage.getItem("taskpilot_theme") || "light";
    setTheme(savedTheme);
  }, []);

  useEffect(() => {
    document.body.classList.toggle("dark-mode", theme === "dark");
    localStorage.setItem("taskpilot_theme", theme);
  }, [theme]);

  const refreshTasks = useCallback(async () => {
    try {
      const res = await api.getTasks();
      setTasks(res.data || []);
    } catch (err) {
      setError(err.message);
      showToast(`Could not load tasks: ${err.message}`, "danger");
    }
  }, [showToast]);

  const refreshTeam = useCallback(async () => {
    const res = await api.getTeamList();
    setTeamList(res.data || []);
  }, []);

  const refreshReport = useCallback(async (range) => {
    try {
      const res = await api.getReport(range);
      setReportData({ data: res.data || [], stats: res.stats || computeStats([]) });
    } catch (err) {
      showToast(`Could not load report: ${err.message}`, "danger");
    }
  }, [showToast]);

  useEffect(() => {
    async function init() {
      setLoading(true);
      try {
        await Promise.all([refreshTeam(), refreshTasks()]);
      } catch (err) {
        setError(err.message);
        showToast(`Could not reach the API: ${err.message}`, "danger");
      } finally {
        setLoading(false);
      }
    }
    init();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    refreshReport(reportMode);
  }, [reportMode, tasks, refreshReport]);

  /* ------------------------------------------------------------------
     CRUD operations
     ------------------------------------------------------------------ */

  const saveTask = useCallback(
    async (payload, id) => {
      if (new Date(payload.deadline) < new Date(payload.startDate)) {
        notify("Deadline cannot be earlier than the start date.", "error");
        return false;
      }
      if (payload.startDate === payload.deadline && payload.endTime <= payload.startTime) {
        notify("End time must be after start time.", "error");
        return false;
      }
      try {
        if (id) {
          await api.updateTask(id, payload);
          notify("Task updated successfully.");
        } else {
          await api.createTask(payload);
          notify("Task added successfully.");
        }
        await refreshTasks();
        setTaskModalOpen(false);
        setEditingTask(null);
        return true;
      } catch (err) {
        notify(`Save failed: ${err.message}`, "error");
        return false;
      }
    },
    [refreshTasks]
  );

  const changeStatus = useCallback(
    async (id, status) => {
      try {
        await api.updateStatus(id, status);
        await refreshTasks();
        showToast(`Status updated to "${status}".`);
      } catch (err) {
        showToast(`Update failed: ${err.message}`, "danger");
      } finally {
        setStatusModalTaskId(null);
      }
    },
    [refreshTasks, showToast]
  );

  const removeTask = useCallback(
    async (id) => {
      try {
        await api.deleteTask(id);
        await refreshTasks();
        showToast("Task deleted.", "danger");
      } catch (err) {
        showToast(`Delete failed: ${err.message}`, "danger");
      }
    },
    [refreshTasks, showToast]
  );

  const clearAllTasks = useCallback(async () => {
    try {
      await api.deleteAllTasks();
      await refreshTasks();
      showToast("All task data cleared.", "info");
    } catch (err) {
      showToast(`Clear failed: ${err.message}`, "danger");
    }
  }, [refreshTasks, showToast]);

  const saveTeamMember = useCallback(
    async (payload, id) => {
      try {
        if (id) {
          await api.updateTeamMember(id, payload);
          showToast("Team member updated successfully.");
        } else {
          await api.createTeamMember(payload);
          showToast("Team member added successfully.");
        }
        await refreshTeam();
        setTeamModalOpen(false);
        setEditingMember(null);
        return true;
      } catch (err) {
        showToast(`Save failed: ${err.message}`, "danger");
        return false;
      }
    },
    [refreshTeam, showToast]
  );

  const removeTeamMember = useCallback(
    async (id) => {
      try {
        await api.deleteTeamMember(id);
        await refreshTeam();
        showToast("Team member deleted.", "danger");
      } catch (err) {
        showToast(`Delete failed: ${err.message}`, "danger");
      }
    },
    [refreshTeam, showToast]
  );

  /* ------------------------------------------------------------------
     Derived data: filtered/sorted task list for the Tasks table
     ------------------------------------------------------------------ */
  const filteredTasks = useMemo(() => {
    const term = search.toLowerCase();
    let list = tasks.filter((t) => {
      const matchesSearch =
        !term ||
        t.title.toLowerCase().includes(term) ||
        t.employeeName.toLowerCase().includes(term) ||
        (t.projectName || "").toLowerCase().includes(term) ||
        t.description.toLowerCase().includes(term);
      const matchesEmp = !filterEmployee || t.employeeName === filterEmployee;
      const matchesPriority = !filterPriority || t.priority === filterPriority;
      const matchesStatus = !filterStatus || t.status === filterStatus;
      return matchesSearch && matchesEmp && matchesPriority && matchesStatus;
    });

    if (sortKey) {
      list = [...list].sort((a, b) => {
        let va = a[sortKey];
        let vb = b[sortKey];
        if (sortKey === "startDate" || sortKey === "deadline") {
          va = new Date(va);
          vb = new Date(vb);
        } else {
          va = (va || "").toString().toLowerCase();
          vb = (vb || "").toString().toLowerCase();
        }
        if (va < vb) return -1 * sortDir;
        if (va > vb) return 1 * sortDir;
        return 0;
      });
    }
    return list;
  }, [tasks, search, filterEmployee, filterPriority, filterStatus, sortKey, sortDir]);

  const toggleSort = useCallback(
    (key) => {
      if (sortKey === key) {
        setSortDir((d) => d * -1);
      } else {
        setSortKey(key);
        setSortDir(1);
      }
    },
    [sortKey]
  );

  const resetFilters = useCallback(() => {
    setSearch("");
    setFilterEmployee("");
    setFilterPriority("");
    setFilterStatus("");
    setSortKey(null);
    setSortDir(1);
  }, []);

  /* ------------------------------------------------------------------
     Modal helpers
     ------------------------------------------------------------------ */
  const openAddModal = useCallback(() => {
    setEditingTask(null);
    setTaskModalOpen(true);
  }, []);

  const openEditModal = useCallback((task) => {
    setEditingTask(task);
    setTaskModalOpen(true);
  }, []);

  const closeTaskModal = useCallback(() => {
    setTaskModalOpen(false);
    setEditingTask(null);
  }, []);

  const openAddMemberModal = useCallback(() => {
    setEditingMember(null);
    setTeamModalOpen(true);
  }, []);

  const openEditMemberModal = useCallback((member) => {
    setEditingMember(member);
    setTeamModalOpen(true);
  }, []);

  const closeTeamModal = useCallback(() => {
    setTeamModalOpen(false);
    setEditingMember(null);
  }, []);

  const value = {
    tasks, team, teamList, loading, error,
    theme, setTheme,
    activeSection, setActiveSection,
    sidebarOpen, setSidebarOpen,
    search, setSearch,
    filterEmployee, setFilterEmployee,
    filterPriority, setFilterPriority,
    filterStatus, setFilterStatus,
    sortKey, sortDir, toggleSort, resetFilters,
    filteredTasks,
    reportMode, setReportMode, reportData,
    taskModalOpen, editingTask, openAddModal, openEditModal, closeTaskModal,
    statusModalTaskId, setStatusModalTaskId,
    teamModalOpen, editingMember, openAddMemberModal, openEditMemberModal, closeTeamModal,
    toasts, showToast, dismissToast,
    saveTask, changeStatus, removeTask, clearAllTasks, refreshTasks,
    saveTeamMember, removeTeamMember, refreshTeam,
    todayISO
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used within AppProvider");
  return ctx;
}
