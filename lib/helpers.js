export function escapeHtml(str) {
    return str ?? "";
}

export function formatDate(dateStr) {
    if (!dateStr) return "-";
    const d = new Date(dateStr + "T00:00:00");
    return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

export function isOverdue(task) {
    if (task.status === "Completed") return false;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const dl = new Date(task.deadline + "T00:00:00");
    return dl < today;
}

export function statusClass(status) {
    return "status-" + status.replace(/\s+/g, "-");
}

export function initials(name) {
    return (name || "")
        .split(" ")
        .filter(Boolean)
        .slice(0, 2)
        .map((w) => w[0])
        .join("")
        .toUpperCase();
}

export function computeStats(list) {
    const total = list.length;
    const completed = list.filter((t) => t.status === "Completed").length;
    const pending = list.filter((t) => t.status === "Pending").length;
    const inProgress = list.filter((t) => t.status === "In Progress").length;
    const rate = total ? Math.round((completed / total) * 100) : 0;
    return { total, completed, pending, inProgress, rate };
}

export function todayISO() {
    return new Date().toISOString().split("T")[0];
}
