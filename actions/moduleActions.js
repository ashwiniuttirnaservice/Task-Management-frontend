"use server";

import { revalidatePath } from "next/cache";
import { authedFetch } from "@/lib/serverFetch";

function revalidate() {
    revalidatePath("/projects");
    revalidatePath("/tasks");
    revalidatePath("/dashboard");
}

// Returns { success, data: tree[] } — unwraps the API's { modules } envelope
export async function getModuleTree(projectId) {
    const result = await authedFetch("GET", `/projects/${projectId}/modules`);
    if (!result.success) return result;
    return { success: true, data: result.data?.modules ?? [] };
}

export async function createModule(projectId, payload) {
    const result = await authedFetch("POST", `/projects/${projectId}/modules`, payload);
    if (result.success) revalidate();
    return result;
}

export async function createSubmodule(parentId, payload) {
    const result = await authedFetch("POST", `/modules/${parentId}/submodules`, payload);
    if (result.success) revalidate();
    return result;
}

export async function updateModule(id, payload) {
    const result = await authedFetch("PUT", `/modules/${id}`, payload);
    if (result.success) revalidate();
    return result;
}

export async function deleteModule(id) {
    const result = await authedFetch("DELETE", `/modules/${id}`);
    if (result.success) revalidate();
    return result;
}

// parentId: id | null (top level); index: position among the new siblings (default: last)
export async function moveModule(id, parentId, index) {
    const result = await authedFetch("POST", `/modules/${id}/move`, { parentId, index });
    if (result.success) revalidate();
    return result;
}

export async function setModuleArchived(id, archived) {
    const result = await authedFetch("POST", `/modules/${id}/${archived ? "archive" : "unarchive"}`);
    if (result.success) revalidate();
    return result;
}
