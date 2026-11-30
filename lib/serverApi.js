import { cookies } from "next/headers";

const BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5002/api";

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
    getTeam: () => get("/team/list"),
    getProjects: () => get("/projects"),
    getReport: (range) => get(`/tasks/report/${range}`),
    me: () => get("/auth/me"),
    getMyProfile: () => get("/team/me"),
};
