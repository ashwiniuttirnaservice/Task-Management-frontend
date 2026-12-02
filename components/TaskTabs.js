"use client";

import { TAB_ORDER, BUCKET_META } from "@/lib/taskTheme";

export default function TaskTabs({ activeTab, onChange, counts }) {
    return (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3">
            {TAB_ORDER.map((key) => {
                const { label, Icon, tabActive, tabIdle, countActive, countIdle } =
                    BUCKET_META[key];
                const active = activeTab === key;
                return (
                    <button
                        key={key}
                        type="button"
                        onClick={() => onChange(key)}
                        aria-pressed={active}
                        className={`flex items-center justify-center gap-1.5 sm:gap-2 px-2 sm:px-4 py-3 rounded-2xl border text-xs sm:text-sm font-semibold transition-all ${
                            active ? tabActive : `bg-surface border-border ${tabIdle}`
                        }`}
                    >
                        <Icon size={16} className="shrink-0" />
                        <span className="truncate">{label}</span>
                        <span
                            className={`min-w-5 px-1.5 py-0.5 rounded-full text-[0.68rem] font-bold ${active ? countActive : countIdle}`}
                        >
                            {counts[key] ?? 0}
                        </span>
                    </button>
                );
            })}
        </div>
    );
}
