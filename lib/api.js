// frontend/lib/api.js
import axios from "axios";
import { API_BASE } from "@/lib/config";

const http = axios.create({
    baseURL: API_BASE,
    headers: { "Content-Type": "application/json" },
    withCredentials: true, // send httpOnly cookie on every request
});

// Unwrap envelope on success, throw readable error on failure
http.interceptors.response.use(
    (res) => res.data?.data ?? null,
    (err) => {
        const status = err.response?.status;
        const url = err.config?.url ?? "";
        const method = err.config?.method?.toUpperCase() ?? "";

        // log full error detail to browser console
        console.error(
            `[API] ${method} ${url} failed`,
            "\nstatus:",
            status ?? "network error (no response)",
            "\nmessage:",
            err.message,
            "\nresponse:",
            err.response?.data ?? null,
            "\nfull error:",
            err
        );

        if (status === 401 && typeof window !== "undefined") {
            window.location.replace("/login");
            return new Promise(() => {}); // hang — page is navigating away
        }

        const message = err.response?.data?.message || err.message || "Request failed";
        return Promise.reject(new Error(message));
    }
);

export const api = {
    // Tasks
    getTasks: (params = {}) =>
        http.get("/tasks", {
            // arrays (multi-select filters) are sent comma-separated: members=a,b
            params: Object.fromEntries(
                Object.entries(params)
                    .map(([k, v]) => [k, Array.isArray(v) ? v.join(",") : v])
                    .filter(([, v]) => v != null && v !== "")
            ),
        }),
    createTask: (payload) => http.post("/tasks", payload),
    updateTask: (id, payload) => http.put(`/tasks/${id}`, payload),
    updateStatus: (id, status) => http.patch(`/tasks/${id}/status`, { status }),
    deleteTask: (id) => http.delete(`/tasks/${id}`),
    deleteAllTasks: () => http.delete("/tasks"),
    getStatsSummary: () => http.get("/tasks/stats/summary"),
    getReport: (range) => http.get(`/tasks/report/${range}`),
    getModuleReport: (projectId) =>
        http.get("/tasks/report/modules", { params: projectId ? { projectId } : {} }),

    // Projects
    getProjects: () => http.get("/projects"),
    createProject: (payload) => http.post("/projects", payload),
    updateProject: (id, payload) => http.put(`/projects/${id}`, payload),
    deleteProject: (id) => http.delete(`/projects/${id}`),

    // Modules (project -> module -> submodule tree)
    getModuleTree: (projectId, params) => http.get(`/projects/${projectId}/modules`, { params }),
    getModuleTasks: (moduleId, params) => http.get(`/modules/${moduleId}/tasks`, { params }),
    createModule: (projectId, payload) => http.post(`/projects/${projectId}/modules`, payload),
    createSubmodule: (parentId, payload) => http.post(`/modules/${parentId}/submodules`, payload),
    updateModule: (id, payload) => http.put(`/modules/${id}`, payload),
    deleteModule: (id) => http.delete(`/modules/${id}`),

    // Project resources (file upload -> backend -> AWS)
    // formData must contain: files (File), and optionally title/type/category/description
    uploadProjectResource: (id, formData, onProgress) =>
        http.post(`/projects/${id}/resources`, formData, {
            headers: { "Content-Type": "multipart/form-data" },
            timeout: 0, // big videos: no client-side timeout
            onUploadProgress: (e) => {
                if (e.total) onProgress?.(Math.round((e.loaded * 100) / e.total));
            },
        }),
    deleteProjectResource: (id, resourceId) =>
        http.delete(`/projects/${id}/resources/${resourceId}`),

    // Task attachments (file upload -> backend -> AWS)
    uploadTaskResource: (id, formData, onProgress) =>
        http.post(`/tasks/${id}/resources`, formData, {
            headers: { "Content-Type": "multipart/form-data" },
            timeout: 0,
            onUploadProgress: (e) => {
                if (e.total) onProgress?.(Math.round((e.loaded * 100) / e.total));
            },
        }),
    deleteTaskResource: (id, resourceId) => http.delete(`/tasks/${id}/resources/${resourceId}`),

    // Team
    getMyProfile: () => http.get("/team/me"),
    getTeamList: () => http.get("/team/list"),
    createTeamMember: (payload) => http.post("/team", payload),
    updateTeamMember: (id, payload) => http.put(`/team/${id}`, payload),
    deleteTeamMember: (id) => http.delete(`/team/${id}`),
};
