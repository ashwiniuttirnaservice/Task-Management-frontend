"use client";

import { CalendarDays, CalendarCheck, Clock, Hourglass } from "lucide-react";
import { formatDate } from "@/lib/helpers";
import { getTheme, fmtTime } from "@/lib/taskTheme";

function Cell({ Icon, label, value, color, danger }) {
    return (
        <div className="min-w-0">
            <p className="flex items-center gap-1 text-[0.62rem] uppercase tracking-wider font-semibold text-text-muted">
                <Icon size={10} style={{ color: danger ? "#dc2626" : color }} />
                {label}
            </p>
            <p
                className={`text-xs font-semibold truncate ${danger ? "" : "text-text-primary"}`}
                style={danger ? { color: "#dc2626" } : undefined}
            >
                {value}
            </p>
        </div>
    );
}

export default function TaskSchedule({ task, bucketKey, overdue }) {
    const t = getTheme(bucketKey);
    return (
        <div
            className="grid grid-cols-2 gap-x-3 gap-y-2.5 rounded-xl border p-3 mb-3"
            style={{ background: t.box, borderColor: t.border }}
        >
            <Cell
                Icon={CalendarDays}
                label="Start Date"
                value={task.startDate ? formatDate(task.startDate) : "—"}
                color={t.c1}
            />
            <Cell Icon={Clock} label="Start Time" value={fmtTime(task.startTime)} color={t.c1} />
            <Cell
                Icon={CalendarCheck}
                label="Deadline"
                value={task.deadline ? formatDate(task.deadline) : "—"}
                color={t.c1}
                danger={overdue}
            />
            <Cell
                Icon={Hourglass}
                label="End Time"
                value={fmtTime(task.endTime)}
                color={t.c1}
                danger={overdue}
            />
        </div>
    );
}
