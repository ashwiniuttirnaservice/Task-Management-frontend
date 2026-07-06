const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

async function request(path, options = {}) {
  const res = await fetch(`${API_URL}${path}`, {
    headers: { "Content-Type": "application/json" },
    ...options
  });

  let body;
  try {
    body = await res.json();
  } catch {
    body = null;
  }

  if (!res.ok || (body && body.success === false)) {
    const message = (body && body.message) || `Request failed (${res.status})`;
    throw new Error(message);
  }
  return body;
}

export const api = {
  // Tasks
  getTasks: (params = {}) => {
    const qs = new URLSearchParams(Object.entries(params).filter(([, v]) => v)).toString();
    return request(`/tasks${qs ? `?${qs}` : ""}`);
  },
  createTask: (payload) => request("/tasks", { method: "POST", body: JSON.stringify(payload) }),
  updateTask: (id, payload) => request(`/tasks/${id}`, { method: "PUT", body: JSON.stringify(payload) }),
  updateStatus: (id, status) => request(`/tasks/${id}/status`, { method: "PATCH", body: JSON.stringify({ status }) }),
  deleteTask: (id) => request(`/tasks/${id}`, { method: "DELETE" }),
  deleteAllTasks: () => request(`/tasks`, { method: "DELETE" }),
  getStatsSummary: () => request(`/tasks/stats/summary`),
  getReport: (range) => request(`/tasks/report/${range}`),

  // Team roster
  getTeam: () => request(`/team`),
  getTeamList: () => request(`/team/list`),
  createTeamMember: (payload) => request(`/team`, { method: "POST", body: JSON.stringify(payload) }),
  updateTeamMember: (id, payload) => request(`/team/${id}`, { method: "PUT", body: JSON.stringify(payload) }),
  deleteTeamMember: (id) => request(`/team/${id}`, { method: "DELETE" })
};
