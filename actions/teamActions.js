"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { API_BASE as BASE } from "@/lib/config";

async function authedFetch(method, path, body) {
    const cookieStore = await cookies();
    const token = cookieStore.get("token")?.value;

    const url = `${BASE}${path}`;
    let res;
    try {
        res = await fetch(url, {
            method,
            headers: {
                "Content-Type": "application/json",
                ...(token ? { Cookie: `token=${token}` } : {}),
            },
            ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
            cache: "no-store",
        });
    } catch (err) {
        console.error(`[teamActions] ${method} ${url} → network error:`, err);
        return { error: "Could not reach the server. Is the API running?" };
    }

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
        console.error(`[teamActions] ${method} ${url} → ${res.status}`, data);
        return { error: data.message || `Request failed (${res.status})` };
    }
    return { success: true };
}

function revalidate() {
    try {
        revalidatePath("/members");
        revalidatePath("/tasks");
        revalidatePath("/dashboard");
    } catch (err) {
        console.error("[teamActions] revalidatePath failed:", err);
    }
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
