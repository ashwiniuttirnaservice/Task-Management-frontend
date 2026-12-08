"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";

const BASE = process.env.API_URL || process.env.NEXT_PUBLIC_API_URL || "http://localhost:5002/api";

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
    } catch {
        return { error: "Could not reach the server. Is the API running?" };
    }

    const data = await res.json().catch(() => ({}));
    if (!res.ok) return { error: data.message || `Request failed (${res.status})` };
    return { success: true };
}

function revalidate() {
    revalidatePath("/members");
    revalidatePath("/tasks");
    revalidatePath("/dashboard");
}

export async function createMember(payload) {
    const result = await authedFetch("POST", "/team", payload);
    if (result.success) revalidate();
    return result;
}

export async function updateMember(id, payload) {
    const result = await authedFetch("PUT", `/team/${id}`, payload);
    if (result.success) revalidate();
    return result;
}

export async function deleteMember(id) {
    const result = await authedFetch("DELETE", `/team/${id}`);
    if (result.success) revalidate();
    return result;
}
