"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { API_BASE as BASE } from "@/lib/config";

export async function authedFetch(method, path, body) {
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
        console.error(`[serverFetch] ${method} ${url} → network error:`, err);
        return { error: "Could not reach the server. Is the API running?" };
    }

    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
        if (res.status === 401) redirect("/login");
        console.error(`[serverFetch] ${method} ${url} → ${res.status}`, json);
        return { error: json.message || `Request failed (${res.status})` };
    }
    return { success: true, data: json.data ?? null };
}
