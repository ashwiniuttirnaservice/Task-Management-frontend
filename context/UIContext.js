"use client";

import { createContext, useContext, useState, useCallback, useEffect } from "react";

const UIContext = createContext(null);

export function UIProvider({ children }) {
  // ---- Theme ----
  const [theme, setTheme] = useState("light");

  useEffect(() => {
    const saved = localStorage.getItem("taskpilot_theme") || "light";
    setTheme(saved);
  }, []);

  useEffect(() => {
    document.body.classList.toggle("dark-mode", theme === "dark");
    localStorage.setItem("taskpilot_theme", theme);
  }, [theme]);

  // ---- Navigation ----
  const [activeSection, setActiveSection] = useState("dashboard");
  const [sidebarOpen,   setSidebarOpen]   = useState(false);

  // ---- Toasts ----
  const [toasts, setToasts] = useState([]);

  const showToast = useCallback((message, type = "success") => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 2800);
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // ---- Task modal ----
  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [editingTask,   setEditingTask]   = useState(null);

  const openAddModal  = useCallback(() => { setEditingTask(null); setTaskModalOpen(true); }, []);
  const openEditModal = useCallback((task) => { setEditingTask(task); setTaskModalOpen(true); }, []);
  const closeTaskModal = useCallback(() => { setTaskModalOpen(false); setEditingTask(null); }, []);

  // ---- Status modal ----
  const [statusModalTaskId, setStatusModalTaskId] = useState(null);

  // ---- Team modal ----
  const [teamModalOpen,  setTeamModalOpen]  = useState(false);
  const [editingMember,  setEditingMember]  = useState(null);

  const openAddMemberModal  = useCallback(() => { setEditingMember(null); setTeamModalOpen(true); }, []);
  const openEditMemberModal = useCallback((member) => { setEditingMember(member); setTeamModalOpen(true); }, []);
  const closeTeamModal = useCallback(() => { setTeamModalOpen(false); setEditingMember(null); }, []);

  const value = {
    theme, setTheme,
    activeSection, setActiveSection,
    sidebarOpen, setSidebarOpen,
    toasts, showToast, dismissToast,
    taskModalOpen, editingTask, openAddModal, openEditModal, closeTaskModal,
    statusModalTaskId, setStatusModalTaskId,
    teamModalOpen, editingMember, openAddMemberModal, openEditMemberModal, closeTeamModal,
  };

  return <UIContext.Provider value={value}>{children}</UIContext.Provider>;
}

export function useUI() {
  const ctx = useContext(UIContext);
  if (!ctx) throw new Error("useUI must be used within UIProvider");
  return ctx;
}
