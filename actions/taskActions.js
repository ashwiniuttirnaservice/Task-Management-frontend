"use server";

import { revalidatePath } from "next/cache";
import { authedFetch } from "@/lib/serverFetch";

function revalidate() {
    revalidatePath("/dashboard");
    revalidatePath("/tasks");
}

export async function createTask(payload) {
    const result = await authedFetch("POST", "/tasks", payload);
    if (result.success) revalidate();
    return result;
}

export async function updateTask(id, payload) {
    const result = await authedFetch("PUT", `/tasks/${id}`, payload);
    if (result.success) revalidate();
    return result;
}

export async function updateTaskStatus(id, status) {
    const result = await authedFetch("PATCH", `/tasks/${id}/status`, { status });
    if (result.success) revalidate();
    return result;
}

export async function deleteTask(id) {
    const result = await authedFetch("DELETE", `/tasks/${id}`);
    if (result.success) revalidate();
    return result;
}

export async function clearAllTasks() {
    const result = await authedFetch("DELETE", "/tasks");
    if (result.success) revalidate();
    return result;
}

// Called from the browser after attachments are uploaded directly to the backend
export async function revalidateTasks() {
    revalidate();
}
