"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";

const BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5002/api";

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
        return { error: "Could not reach the server. Is the API running?" };
    }

    const data = await res.json().catch(() => ({}));
    if (!res.ok) return { error: data.message || `Request failed (${res.status})` };
    return { success: true };
}

function revalidate() {
    revalidatePath("/projects");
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
