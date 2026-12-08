import { CheckCircle2, Calendar, CalendarClock, CalendarX2, LayoutList, Clock, Loader2 } from "lucide-react";
import { todayISO } from "@/lib/helpers";

/* ── deadline bucket: today / upcoming / past ───────────────────────────── */

export function bucketOf(task) {
    const today = todayISO();
    if (task.deadline < today) return "past";
    if (task.deadline === today) return "today";
    return "upcoming";
}

// Card colour key: a Completed task is never "overdue", whatever its deadline.
export function cardKeyOf(task) {
    return task.status === "Completed" ? "done" : bucketOf(task);
}

// True only when the deadline has passed AND the work is not finished.
export function isTaskOverdue(task) {
    return task.status !== "Completed" && bucketOf(task) === "past";
}

export const BUCKET_ORDER = ["today", "upcoming", "past"];
export const TAB_ORDER = ["all", ...BUCKET_ORDER];

/* ── badge colours ──────────────────────────────────────────────────────── */

export const PRIORITY_CLS = {
    High: "bg-danger-light text-danger border-danger/20",
    Medium: "bg-amber-light text-amber border-amber/20",
    Low: "bg-teal-light text-teal border-teal/20",
};

export const STATUS_META = {
    Pending:     { cls: "bg-amber-light text-amber",    Icon: Clock        },
    "In Progress": { cls: "bg-blue-light text-blue",    Icon: Loader2      },
    Completed:   { cls: "bg-teal-light text-teal",      Icon: CheckCircle2 },
};

/** @deprecated use STATUS_META */
export const STATUS_CLS = Object.fromEntries(
    Object.entries(STATUS_META).map(([k, v]) => [k, v.cls])
);

export const PRIORITY_OPTIONS = ["High", "Medium", "Low"].map((v) => ({ value: v, label: v }));
export const STATUS_OPTIONS = ["Pending", "In Progress", "Completed"].map((v) => ({
    value: v,
    label: v,
}));

/* ── tab buttons (All / Today / Upcoming / Past) ────────────────────────── */

export const BUCKET_META = {
    all: {
        label: "All",
        Icon: LayoutList,
        empty: "No tasks yet.",
        tabActive:
            "bg-text-primary text-surface border-text-primary shadow-[0_6px_16px_rgba(15,23,42,.25)]",
        tabIdle: "text-text-primary hover:bg-border/40 hover:border-text-muted/40",
        countActive: "bg-white/25 text-white",
        countIdle: "bg-border text-text-secondary",
    },
    today: {
        label: "Today",
        Icon: Calendar,
        empty: "No tasks due today.",
        tabActive: "bg-primary text-white border-primary shadow-[0_6px_16px_rgba(79,70,229,.30)]",
        tabIdle: "text-primary hover:bg-primary-light hover:border-primary/40",
        countActive: "bg-white/25 text-white",
        countIdle: "bg-primary-light text-primary",
    },
    upcoming: {
        label: "Upcoming",
        Icon: CalendarClock,
        empty: "No upcoming tasks.",
        tabActive: "bg-teal text-white border-teal shadow-[0_6px_16px_rgba(13,148,136,.30)]",
        tabIdle: "text-teal hover:bg-teal-light hover:border-teal/40",
        countActive: "bg-white/25 text-white",
        countIdle: "bg-teal-light text-teal",
    },
    past: {
        label: "Overdue",
        Icon: CalendarX2,
        empty: "No overdue tasks.",
        tabActive: "bg-danger text-white border-danger shadow-[0_6px_16px_rgba(220,38,38,.30)]",
        tabIdle: "text-danger hover:bg-danger-light hover:border-danger/40",
        countActive: "bg-white/25 text-white",
        countIdle: "bg-danger-light text-danger",
    },
};

/* ── card theme (inline colours — renders regardless of Tailwind config) ── */

export const THEME = {
    today: {
        label: "Today",
        Icon: Calendar,
        c1: "#4f46e5",
        c2: "#8b5cf6",
        tint: "rgba(79,70,229,0.08)",
        border: "rgba(79,70,229,0.30)",
        box: "rgba(79,70,229,0.10)",
    },
    upcoming: {
        label: "Upcoming",
        Icon: CalendarClock,
        c1: "#0d9488",
        c2: "#34d399",
        tint: "rgba(13,148,136,0.08)",
        border: "rgba(13,148,136,0.30)",
        box: "rgba(13,148,136,0.10)",
    },
    past: {
        label: "Overdue",
        Icon: CalendarX2,
        c1: "#dc2626",
        c2: "#fb923c",
        tint: "rgba(220,38,38,0.08)",
        border: "rgba(220,38,38,0.30)",
        box: "rgba(220,38,38,0.10)",
    },
};

THEME.done = {
    label: "Completed",
    Icon: CheckCircle2,
    c1: "#16a34a",
    c2: "#4ade80",
    tint: "rgba(22,163,74,0.08)",
    border: "rgba(22,163,74,0.30)",
    box: "rgba(22,163,74,0.10)",
};

export const getTheme = (bucketKey) => THEME[bucketKey] ?? THEME.today;

// "18:00" -> "6:00 PM"
export function fmtTime(t) {
    if (!t || !/^\d{1,2}:\d{2}$/.test(t)) return t || "—";
    const [h, m] = t.split(":").map(Number);
    return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h >= 12 ? "PM" : "AM"}`;
}
