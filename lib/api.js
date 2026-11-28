import axios from "axios";

const http = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || "http://localhost:5002/api",
  headers: { "Content-Type": "application/json" },
});

// Unwrap envelope on success, throw readable error on failure
http.interceptors.response.use(
  (res) => res.data?.data ?? null,
  (err) => {
    const message = err.response?.data?.message || err.message || "Request failed";
    return Promise.reject(new Error(message));
  }
);

export const api = {
  // Tasks
  getTasks:      (params = {}) => http.get("/tasks", { params: Object.fromEntries(Object.entries(params).filter(([, v]) => v)) }),
  createTask:    (payload)     => http.post("/tasks", payload),
  updateTask:    (id, payload) => http.put(`/tasks/${id}`, payload),
  updateStatus:  (id, status)  => http.patch(`/tasks/${id}/status`, { status }),
  deleteTask:    (id)          => http.delete(`/tasks/${id}`),
  deleteAllTasks:()            => http.delete("/tasks"),
  getStatsSummary:()           => http.get("/tasks/stats/summary"),
  getReport:     (range)       => http.get(`/tasks/report/${range}`),

  // Team
  getTeamList:        ()           => http.get("/team/list"),
  getTeam:            ()           => http.get("/team"),
  createTeamMember:   (payload)    => http.post("/team", payload),
  updateTeamMember:   (id, payload)=> http.put(`/team/${id}`, payload),
  deleteTeamMember:   (id)         => http.delete(`/team/${id}`),
};
