"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { API_BASE as BASE } from "@/lib/config";

async function authedFetch(method, path, body) {
    const cookieStore = await cookies();
    const token = cookieStore.get("token")?.value;

    let res;
    try {
        res = await fetch(`${BASE}${path}`, {
            method,
            headers: {
                "Content-Type": "application/json",
                ...(token ? { Cookie: `token=${token}` } : {}),
            },
            ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
            cache: "no-store",
        });
    } catch (err) {
        console.error(`[projectActions] ${method} ${BASE}${path} → network error:`, err);
        return { error: "Could not reach the server. Is the API running?" };
    }

    const json = await res.json().catch(() => ({}));
    if (!res.ok) return { error: json.message || `Request failed (${res.status})` };
    // return the unwrapped payload so callers can read e.g. data.project._id
    return { success: true, data: json.data ?? null };
}

function revalidate() {
    revalidatePath("/projects");
    revalidatePath("/members");
    revalidatePath("/tasks");
    revalidatePath("/dashboard");
}

export async function createProject(payload) {
    const result = await authedFetch("POST", "/projects", payload);
    if (result.success) revalidate();
    return result;
}

export async function updateProject(id, payload) {
    const result = await authedFetch("PUT", `/projects/${id}`, payload);
    if (result.success) revalidate();
    return result;
}

export async function deleteProject(id) {
    const result = await authedFetch("DELETE", `/projects/${id}`);
    if (result.success) revalidate();
    return result;
}

// Called from the browser after files are uploaded directly to the backend
export async function revalidateProjects() {
    revalidate();
}
