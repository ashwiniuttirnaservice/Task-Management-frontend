"use client";

import { createContext, useContext, useState, useCallback, useEffect } from "react";
import { api } from "@/lib/api";

const UIContext = createContext(null);

export function UIProvider({ children }) {
    // ---- Theme ----
    const [theme, setTheme] = useState("light");

    useEffect(() => {
        const saved = localStorage.getItem("taskpilot_theme") || "light";
        setTheme(saved);
    }, []);

    useEffect(() => {
        document.documentElement.classList.toggle("dark", theme === "dark");
        document.body.classList.toggle("dark-mode", theme === "dark"); // keep for globals.css CSS vars
        localStorage.setItem("taskpilot_theme", theme);
    }, [theme]);

    // ---- Navigation ----
    const [sidebarOpen, setSidebarOpen] = useState(false);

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
    const [editingTask, setEditingTask] = useState(null);
    // pre-filled values for the NEXT "add task" ({ projectName, projectId, moduleId })
    const [taskModalDefaults, setTaskModalDefaults] = useState(null);

    const openAddModal = useCallback(() => {
        setEditingTask(null);
        setTaskModalOpen(true);
    }, []);
    // separate from openAddModal because Topbar passes the click event to that one
    const openAddModalWith = useCallback((defaults) => {
        setEditingTask(null);
        setTaskModalDefaults(defaults ?? null);
        setTaskModalOpen(true);
    }, []);
    const openEditModal = useCallback((task) => {
        setEditingTask(task);
        setTaskModalOpen(true);
    }, []);
    const closeTaskModal = useCallback(() => {
        setTaskModalOpen(false);
        setEditingTask(null);
        setTaskModalDefaults(null);
    }, []);

    // ---- Status modal ----
    const [statusModalTask, setStatusModalTask] = useState(null);

    // ---- Team modal ----
    const [teamModalOpen, setTeamModalOpen] = useState(false);
    const [editingMember, setEditingMember] = useState(null);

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

    // ---- Project modal ----
    const [projectModalOpen, setProjectModalOpen] = useState(false);
    const [editingProject, setEditingProject] = useState(null);

    const openAddProjectModal = useCallback(() => {
        setEditingProject(null);
        setProjectModalOpen(true);
    }, []);
    const openEditProjectModal = useCallback((p) => {
        setEditingProject(p);
        setProjectModalOpen(true);
    }, []);
    const closeProjectModal = useCallback(() => {
        setProjectModalOpen(false);
        setEditingProject(null);
    }, []);

    // ---- Team data snapshot for modals (set by sections on mount) ----
    const [teamForModal, setTeamForModal] = useState({});
    const [teamListForModal, setTeamListForModal] = useState([]);
    const [projectListForModal, setProjectListForModal] = useState([]);
    const [refetchingTeam, setRefetchingTeam] = useState(false);
    const [refetchingProjects, setRefetchingProjects] = useState(false);

    const refetchTeamForModal = useCallback(async () => {
        setRefetchingTeam(true);
        try {
            const data = await api.getTeamList();
            if (data?.members) setTeamListForModal(data.members);
        } catch {
            showToast("Failed to refresh team list.", "danger");
        }
        setRefetchingTeam(false);
    }, [showToast]);

    const refetchProjectsForModal = useCallback(async () => {
        setRefetchingProjects(true);
        try {
            const data = await api.getProjects();
            if (data?.projects) setProjectListForModal(data.projects);
        } catch {
            showToast("Failed to refresh project list.", "danger");
        }
        setRefetchingProjects(false);
    }, [showToast]);

    // ---- Search (Topbar) ----
    const [search, setSearch] = useState("");

    const value = {
        theme,
        setTheme,
        sidebarOpen,
        setSidebarOpen,
        toasts,
        showToast,
        dismissToast,
        search,
        setSearch,
        taskModalOpen,
        editingTask,
        openAddModal,
        openEditModal,
        closeTaskModal,
        taskModalDefaults,
        openAddModalWith,
        statusModalTask,
        setStatusModalTask,
        teamModalOpen,
        editingMember,
        openAddMemberModal,
        openEditMemberModal,
        closeTeamModal,
        projectModalOpen,
        editingProject,
        openAddProjectModal,
        openEditProjectModal,
        closeProjectModal,
        teamForModal,
        setTeamForModal,
        teamListForModal,
        setTeamListForModal,
        projectListForModal,
        setProjectListForModal,
        refetchingTeam,
        refetchTeamForModal,
        refetchingProjects,
        refetchProjectsForModal,
    };

    return <UIContext.Provider value={value}>{children}</UIContext.Provider>;
}

export function useUI() {
    const ctx = useContext(UIContext);
    if (!ctx) throw new Error("useUI must be used within UIProvider");
    return ctx;
}
