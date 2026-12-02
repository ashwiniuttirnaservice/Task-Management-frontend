// frontend/lib/resourceSubmit.js
// Shared submit helpers for any form that has a `resources` field array.

/**
 * Splits form resources into:
 *  - newFiles:      rows with a NEW File picked in the browser (uploaded separately)
 *  - jsonResources: everything else (links + already-uploaded files) -> sent as JSON
 */
export function splitResources(resources = []) {
    const newFiles = [];
    const jsonResources = [];
    for (const r of resources) {
        if (r.source === "upload" && r.file) {
            newFiles.push(r);
        } else {
            const { file, ...rest } = r; // never send File objects as JSON
            jsonResources.push({ ...rest, _id: rest._id || undefined });
        }
    }
    return { newFiles, jsonResources };
}

/**
 * Uploads files one by one.
 * upload(formData, onPercent) -> e.g. (fd, pct) => api.uploadTaskResource(id, fd, pct)
 * fieldName: "projectFiles" or "taskFiles" (must match the route's multer field).
 * onProgress({ index, total, percent }) is called as it goes.
 */
export async function uploadResourceFiles({ newFiles, upload, onProgress, fieldName = "files" }) {
    const total = newFiles.length;
    for (let i = 0; i < total; i++) {
        const r = newFiles[i];
        const fd = new FormData();
        fd.append(fieldName, r.file); // "projectFiles" | "taskFiles" -> picks the AWS folder on the backend
        if (r.title) fd.append("title", r.title);
        if (r.type) fd.append("type", r.type);
        if (r.category) fd.append("category", r.category);
        if (r.description) fd.append("description", r.description);

        onProgress?.({ index: i + 1, total, percent: 0 });
        await upload(fd, (percent) => onProgress?.({ index: i + 1, total, percent }));
    }
}
