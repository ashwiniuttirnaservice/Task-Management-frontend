"use client";

import { TAB_ORDER, BUCKET_META } from "@/lib/taskTheme";

export default function TaskTabs({ activeTab, onChange, counts }) {
    return (
        <div className="-mx-0 flex gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none]">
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
                        className={`inline-flex items-center gap-1.5 whitespace-nowrap px-3 py-1.5 rounded-xl border text-xs font-semibold transition-all shrink-0 ${
                            active ? tabActive : `bg-surface border-border ${tabIdle}`
                        }`}
                    >
                        <Icon size={13} className="shrink-0" />
                        {label}
                        <span
                            className={`min-w-[1.1rem] text-center px-1 py-px rounded-full text-[0.6rem] font-bold ${active ? countActive : countIdle}`}
                        >
                            {counts[key] ?? 0}
                        </span>
                    </button>
                );
            })}
        </div>
    );
}
