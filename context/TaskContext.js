"use client";

import { createContext, useContext, useState, useCallback, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { todayISO } from "@/lib/helpers";
import { notify } from "@/lib/confirm";
import { useUI } from "@/context/UIContext";

const TaskContext = createContext(null);

export function TaskProvider({ children }) {
  const { showToast, setTaskModalOpen, setEditingTask, setStatusModalTaskId } = useUI();
  const queryClient = useQueryClient();

  // ---- Filters / sort ----
  const [search,         setSearch]         = useState("");
  const [filterEmployee, setFilterEmployee] = useState("");
  const [filterPriority, setFilterPriority] = useState("");
  const [filterStatus,   setFilterStatus]   = useState("");
  const [sortKey,        setSortKey]        = useState(null);
  const [sortDir,        setSortDir]        = useState(1);

  // ---- Fetch ----
  const { data, isLoading: loading, error: queryError } = useQuery({
    queryKey: ["tasks"],
    queryFn:  () => api.getTasks(),
  });

  const tasks = data?.tasks || [];
  const error = queryError?.message || "";

  const invalidateTasks = () => queryClient.invalidateQueries({ queryKey: ["tasks"] });

  // ---- Mutations ----
  const createMutation = useMutation({
    mutationFn: (payload) => api.createTask(payload),
    onSuccess: () => { invalidateTasks(); notify("Task added successfully."); setTaskModalOpen(false); setEditingTask(null); },
    onError:   (err) => notify(`Save failed: ${err.message}`, "error"),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }) => api.updateTask(id, payload),
    onSuccess: () => { invalidateTasks(); notify("Task updated successfully."); setTaskModalOpen(false); setEditingTask(null); },
    onError:   (err) => notify(`Save failed: ${err.message}`, "error"),
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, status }) => api.updateStatus(id, status),
    onSuccess: (_, { status }) => { invalidateTasks(); showToast(`Status updated to "${status}".`); setStatusModalTaskId(null); },
    onError:   (err) => { showToast(`Update failed: ${err.message}`, "danger"); setStatusModalTaskId(null); },
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => api.deleteTask(id),
    onSuccess: () => { invalidateTasks(); showToast("Task deleted.", "danger"); },
    onError:   (err) => showToast(`Delete failed: ${err.message}`, "danger"),
  });

  const clearMutation = useMutation({
    mutationFn: () => api.deleteAllTasks(),
    onSuccess: () => { invalidateTasks(); showToast("All task data cleared.", "info"); },
    onError:   (err) => showToast(`Clear failed: ${err.message}`, "danger"),
  });

  // ---- Action helpers ----
  const saveTask = useCallback(async (payload, id) => {
    if (id) updateMutation.mutate({ id, payload });
    else    createMutation.mutate(payload);
    return true;
  }, [createMutation, updateMutation]);

  const changeStatus  = useCallback((id, status) => statusMutation.mutate({ id, status }), [statusMutation]);
  const removeTask    = useCallback((id) => deleteMutation.mutate(id), [deleteMutation]);
  const clearAllTasks = useCallback(() => clearMutation.mutate(), [clearMutation]);
  const refreshTasks  = useCallback(() => invalidateTasks(), [queryClient]);

  // ---- Derived: filtered + sorted ----
  const filteredTasks = useMemo(() => {
    const term = search.toLowerCase();
    let list = tasks.filter((t) => {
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
        let va = a[sortKey];
        let vb = b[sortKey];
        if (sortKey === "startDate" || sortKey === "deadline") {
          va = new Date(va); vb = new Date(vb);
        } else {
          va = (va || "").toString().toLowerCase();
          vb = (vb || "").toString().toLowerCase();
        }
        return va < vb ? -sortDir : va > vb ? sortDir : 0;
      });
    }
    return list;
  }, [tasks, search, filterEmployee, filterPriority, filterStatus, sortKey, sortDir]);

  const toggleSort = useCallback((key) => {
    if (sortKey === key) setSortDir((d) => d * -1);
    else { setSortKey(key); setSortDir(1); }
  }, [sortKey]);

  const resetFilters = useCallback(() => {
    setSearch(""); setFilterEmployee(""); setFilterPriority(""); setFilterStatus(""); setSortKey(null); setSortDir(1);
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
