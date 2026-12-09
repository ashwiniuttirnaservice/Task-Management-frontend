"use server";

import { revalidatePath } from "next/cache";
import { authedFetch } from "@/lib/serverFetch";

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
