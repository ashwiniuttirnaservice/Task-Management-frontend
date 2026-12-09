"use server";

import { cookies } from "next/headers";
import { API_BASE as BASE } from "@/lib/config";

const COOKIE_NAME = "token";
const COOKIE_OPTS = {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 7 * 24 * 60 * 60, // seconds
    path: "/",
};

export async function loginAction(email, password) {
    let res;
    try {
        res = await fetch(`${BASE}/auth/login`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email, password }),
            cache: "no-store",
        });
    } catch (err) {
        console.error("[authActions] POST /auth/login → network error:", err);
        return { error: "Could not reach the server. Is the API running?" };
    }

    const json = await res.json().catch(() => ({}));
    if (!res.ok) return { error: json.message || `Login failed (${res.status})` };

    // Extract the JWT from the backend Set-Cookie and re-set it on the Next.js response
    // so the browser receives it from the same origin as the frontend.
    const setCookie = res.headers.get("set-cookie");
    if (setCookie) {
        const match = setCookie.match(/token=([^;]+)/);
        if (match) {
            const cookieStore = await cookies();
            cookieStore.set(COOKIE_NAME, match[1], COOKIE_OPTS);
        }
    }

    return { success: true, data: json.data ?? null };
}

export async function logoutAction() {
    const cookieStore = await cookies();
    const token = cookieStore.get(COOKIE_NAME)?.value;

    // Best-effort call to backend (fire-and-forget — clearing the cookie is what matters)
    try {
        await fetch(`${BASE}/auth/logout`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                ...(token ? { Cookie: `${COOKIE_NAME}=${token}` } : {}),
            },
            cache: "no-store",
        });
    } catch {}

    cookieStore.delete(COOKIE_NAME);
    return { success: true };
}

export async function meAction() {
    const cookieStore = await cookies();
    const token = cookieStore.get(COOKIE_NAME)?.value;
    if (!token) return { data: null };

    try {
        const res = await fetch(`${BASE}/auth/me`, {
            headers: {
                "Content-Type": "application/json",
                Cookie: `${COOKIE_NAME}=${token}`,
            },
            cache: "no-store",
        });
        if (!res.ok) return { data: null };
        const json = await res.json().catch(() => ({}));
        return { data: json.data ?? null };
    } catch {
        return { data: null };
    }
}
