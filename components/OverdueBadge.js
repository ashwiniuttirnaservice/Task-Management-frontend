"use client";

import { CalendarX2 } from "lucide-react";

// Red "N overdue" pill for module nodes (Path / Cards / Diagram). Renders nothing for 0.
export default function OverdueBadge({ count, className = "" }) {
    if (!count) return null;
    return (
        <span
            data-testid="overdue-badge"
            data-count={count}
            title={`${count} overdue task${count !== 1 ? "s" : ""}`}
            className={`inline-flex items-center gap-1 rounded-full bg-danger-light px-1.5 py-px text-[10px] font-semibold text-danger whitespace-nowrap ${className}`}
        >
            <CalendarX2 size={10} className="shrink-0" />
            {count} overdue
        </span>
    );
}
