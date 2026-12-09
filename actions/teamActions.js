"use server";

import { revalidatePath } from "next/cache";
import { authedFetch } from "@/lib/serverFetch";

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
