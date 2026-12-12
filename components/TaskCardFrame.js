"use client";

import { getTheme } from "@/lib/taskTheme";

export default function TaskCardFrame({ bucketKey, children }) {
    const t = getTheme(bucketKey);
    return (
        <div
            data-testid="task-card"
            className="group relative overflow-hidden flex flex-col rounded-2xl border bg-surface shadow-sm hover:shadow-lg hover:-translate-y-0.5 transition-all"
            style={{
                borderColor: t.border,
                backgroundImage: `linear-gradient(160deg, ${t.tint}, transparent 60%)`,
            }}
        >
            <div
                className="h-1.5 w-full"
                style={{ backgroundImage: `linear-gradient(90deg, ${t.c1}, ${t.c2})` }}
            />
            <div className="p-4 flex flex-col flex-1">{children}</div>
        </div>
    );
}

export function BucketBadge({ bucketKey }) {
    const t = getTheme(bucketKey);
    const Icon = t.Icon;
    return (
        <span
            className="inline-flex items-center gap-1 text-[0.68rem] font-bold px-2.5 py-0.5 rounded-full text-white"
            style={{ backgroundImage: `linear-gradient(90deg, ${t.c1}, ${t.c2})` }}
        >
            <Icon size={10} />
            {t.label}
        </span>
    );
}
