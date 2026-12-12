import { cookies } from "next/headers";

import { API_BASE as BASE } from "@/lib/config";

async function get(path) {
    const cookieStore = await cookies();
    const token = cookieStore.get("token")?.value;

    try {
        const res = await fetch(`${BASE}${path}`, {
            headers: {
                "Content-Type": "application/json",
                ...(token ? { Cookie: `token=${token}` } : {}),
            },
            cache: "no-store",
        });
        if (!res.ok) return null;
        const body = await res.json();
        return body.data ?? null;
    } catch {
        return null;
    }
}

export const serverApi = {
    getTasks: () => get("/tasks"),
    getMyTasks: () => get("/tasks"), // employees only see their own (filtered server-side)
    getTeamList: () => get("/team/list"),
    getProjects: () => get("/projects"),
    getProject: (id) => get(`/projects/${encodeURIComponent(id)}`),
    getModuleTree: (projectId) => get(`/projects/${encodeURIComponent(projectId)}/modules`),
    getReport: (range) => get(`/tasks/report/${range}`),
    me: () => get("/auth/me"),
    getMyProfile: () => get("/team/me"),
};
