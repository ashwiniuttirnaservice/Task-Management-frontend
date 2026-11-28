"use client";

import { createContext, useContext, useState, useCallback, useMemo, useEffect } from "react";
import { api } from "@/lib/api";
import { todayISO } from "@/lib/helpers";
import { notify } from "@/lib/confirm";
import { useUI } from "@/context/UIContext";

const TaskContext = createContext(null);

export function TaskProvider({ children }) {
  const { showToast, setTaskModalOpen, setEditingTask, setStatusModalTaskId } = useUI();

  // ---- Data ----
  const [tasks,   setTasks]   = useState([]);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState("");

  // ---- Filters / sort ----
  const [search,         setSearch]         = useState("");
  const [filterEmployee, setFilterEmployee] = useState("");
  const [filterPriority, setFilterPriority] = useState("");
  const [filterStatus,   setFilterStatus]   = useState("");
  const [sortKey,        setSortKey]        = useState(null);
  const [sortDir,        setSortDir]        = useState(1);

  // ---- Fetch ----
  const refreshTasks = useCallback(async () => {
    try {
      const res = await api.getTasks();
      setTasks(res.data?.tasks || []);
    } catch (err) {
      setError(err.message);
      showToast(`Could not load tasks: ${err.message}`, "danger");
    }
  }, [showToast]);

  useEffect(() => {
    setLoading(true);
    refreshTasks().finally(() => setLoading(false));
  }, [refreshTasks]);

  // ---- CRUD ----
  const saveTask = useCallback(async (payload, id) => {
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
  }, [refreshTasks, setTaskModalOpen, setEditingTask]);

  const changeStatus = useCallback(async (id, status) => {
    try {
      await api.updateStatus(id, status);
      await refreshTasks();
      showToast(`Status updated to "${status}".`);
    } catch (err) {
      showToast(`Update failed: ${err.message}`, "danger");
    } finally {
      setStatusModalTaskId(null);
    }
  }, [refreshTasks, showToast, setStatusModalTaskId]);

  const removeTask = useCallback(async (id) => {
    try {
      await api.deleteTask(id);
      await refreshTasks();
      showToast("Task deleted.", "danger");
    } catch (err) {
      showToast(`Delete failed: ${err.message}`, "danger");
    }
  }, [refreshTasks, showToast]);

  const clearAllTasks = useCallback(async () => {
    try {
      await api.deleteAllTasks();
      await refreshTasks();
      showToast("All task data cleared.", "info");
    } catch (err) {
      showToast(`Clear failed: ${err.message}`, "danger");
    }
  }, [refreshTasks, showToast]);

  // ---- Derived: filtered + sorted list ----
  const filteredTasks = useMemo(() => {
    const term = search.toLowerCase();
    let list = tasks.filter((t) => {
      const matchesSearch =
        !term ||
        t.title.toLowerCase().includes(term) ||
        t.employeeName.toLowerCase().includes(term) ||
        (t.projectName || "").toLowerCase().includes(term) ||
        t.description.toLowerCase().includes(term);
      const matchesEmp      = !filterEmployee || t.employeeName === filterEmployee;
      const matchesPriority = !filterPriority || t.priority     === filterPriority;
      const matchesStatus   = !filterStatus   || t.status       === filterStatus;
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
        if (va > vb) return  1 * sortDir;
        return 0;
      });
    }
    return list;
  }, [tasks, search, filterEmployee, filterPriority, filterStatus, sortKey, sortDir]);

  const toggleSort = useCallback((key) => {
    if (sortKey === key) {
      setSortDir((d) => d * -1);
    } else {
      setSortKey(key);
      setSortDir(1);
    }
  }, [sortKey]);

  const resetFilters = useCallback(() => {
    setSearch("");
    setFilterEmployee("");
    setFilterPriority("");
    setFilterStatus("");
    setSortKey(null);
    setSortDir(1);
  }, []);

  const value = {
    tasks, loading, error,
    search, setSearch,
    filterEmployee, setFilterEmployee,
    filterPriority, setFilterPriority,
    filterStatus,   setFilterStatus,
    sortKey, sortDir, toggleSort, resetFilters,
    filteredTasks,
    refreshTasks,
    saveTask, changeStatus, removeTask, clearAllTasks,
    todayISO,
  };

  return <TaskContext.Provider value={value}>{children}</TaskContext.Provider>;
}

export function useTask() {
  const ctx = useContext(TaskContext);
  if (!ctx) throw new Error("useTask must be used within TaskProvider");
  return ctx;
}
