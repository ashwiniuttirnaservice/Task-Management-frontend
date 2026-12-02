"use client";

import { Clock, RefreshCw } from "lucide-react";

function fmt(iso) {
    if (!iso) return "";
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return "";
    return d.toLocaleString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "numeric",
        minute: "2-digit",
        hour12: true,
    });
}

export default function TaskTimestamps({ task }) {
    const created = fmt(task.createdAt);
    const updated = fmt(task.updatedAt);
    if (!created && !updated) return null;

    // hide "Updated" when it's the same moment as creation (never edited)
    const edited =
        task.updatedAt &&
        task.createdAt &&
        new Date(task.updatedAt).getTime() - new Date(task.createdAt).getTime() > 1000;

    // server renders in its own timezone, browser in the viewer's -> suppress the hydration warning
    return (
        <div className="space-y-0.5 text-[0.68rem] text-text-muted" suppressHydrationWarning>
            {created && (
                <p className="flex items-center gap-1" suppressHydrationWarning>
                    <Clock size={10} className="shrink-0" />
                    <span>Created {created}</span>
                </p>
            )}
            {edited && updated && (
                <p className="flex items-center gap-1" suppressHydrationWarning>
                    <RefreshCw size={10} className="shrink-0" />
                    <span>Updated {updated}</span>
                </p>
            )}
        </div>
    );
}
