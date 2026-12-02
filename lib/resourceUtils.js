export const RESOURCE_TYPES = [
    { value: "repository", label: "Repository" },
    { value: "document", label: "Document" },
    { value: "deployment", label: "Deployment" },
    { value: "design", label: "Design" },
    { value: "reference", label: "Reference" },
    { value: "image", label: "Image" },
    { value: "pdf", label: "PDF" },
    { value: "video", label: "Video" },
    { value: "excel", label: "Excel / CSV" },
    { value: "link", label: "Link" },
    { value: "other", label: "Other" },
];

// blank row for useFieldArray.append()
export function newResource(type = "other") {
    return {
        _id: "",
        title: "",
        type,
        category: "",
        source: "link",
        url: "",
        description: "",
        fileName: "",
        mimeType: "",
        size: 0,
        file: undefined,
    };
}

// must match backend multer limit (backend/middleware/upload.js)
export const MAX_FILE_MB = 200;

export const ACCEPT = "image/*,video/*,.pdf,.xls,.xlsx,.csv,.doc,.docx,.ppt,.pptx,.txt";

export function detectResourceType(file) {
    const name = (file?.name || "").toLowerCase();
    const mime = file?.type || "";
    if (mime.startsWith("image/")) return "image";
    if (mime.startsWith("video/")) return "video";
    if (mime === "application/pdf" || name.endsWith(".pdf")) return "pdf";
    if (/\.(xlsx|xls|csv)$/.test(name)) return "excel";
    return "document";
}

export function formatSize(bytes = 0) {
    if (!bytes) return "";
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
    if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
    return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}
