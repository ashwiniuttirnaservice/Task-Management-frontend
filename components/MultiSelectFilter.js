"use client";
// Searchable multi-select dropdown — same look as the Team Members picker in ProjectModal.

import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown, Check, Search } from "lucide-react";
import { initials } from "@/lib/helpers";

/**
 * @param label        field label shown above the trigger
 * @param options      [{ value, label, sub? }]
 * @param value        array of selected option values
 * @param onChange     (nextArray) => void
 * @param showAvatar   show initials avatar (for people)
 */
export default function MultiSelectFilter({
    label,
    options = [],
    value = [],
    onChange,
    placeholder = "All",
    searchPlaceholder = "Search…",
    emptyText = "No options.",
    showAvatar = false,
}) {
    const [open, setOpen] = useState(false);
    const [query, setQuery] = useState("");
    const ref = useRef(null);

    useEffect(() => {
        if (!open) return;
        function handler(e) {
            if (ref.current && !ref.current.contains(e.target)) setOpen(false);
        }
        document.addEventListener("mousedown", handler, true);
        return () => document.removeEventListener("mousedown", handler, true);
    }, [open]);

    const filtered = useMemo(
        () => options.filter((o) => !query || o.label.toLowerCase().includes(query.toLowerCase())),
        [options, query]
    );

    const summary =
        value.length === 0
            ? placeholder
            : value.length === 1
              ? (options.find((o) => o.value === value[0])?.label ?? value[0])
              : `${value.length} selected`;

    function toggle(v) {
        onChange(value.includes(v) ? value.filter((x) => x !== v) : [...value, v]);
    }

    function selectAllFiltered() {
        onChange(Array.from(new Set([...value, ...filtered.map((o) => o.value)])));
    }

    const active = value.length > 0;

    return (
        <div ref={ref} className="relative">
            <label className="block text-xs font-semibold text-text-secondary mb-1">{label}</label>
            <button
                type="button"
                onClick={() => {
                    setOpen((o) => !o);
                    setQuery("");
                }}
                className={`w-full flex items-center justify-between gap-2 rounded-xl border bg-surface text-sm px-3 py-2 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all ${active ? "border-primary text-primary" : "border-border text-text-primary"}`}
            >
                <span className={`truncate ${active ? "" : "text-text-muted"}`}>{summary}</span>
                <span className="flex items-center gap-1.5 shrink-0">
                    {value.length > 1 && (
                        <span className="min-w-4 h-4 px-1 rounded-full bg-primary text-white text-[0.6rem] flex items-center justify-center font-bold">
                            {value.length}
                        </span>
                    )}
                    <ChevronDown
                        size={14}
                        className={`text-text-muted transition-transform ${open ? "rotate-180" : ""}`}
                    />
                </span>
            </button>

            {open && (
                <div className="absolute left-0 top-full z-50 mt-1 w-full min-w-[240px] max-w-[92vw] bg-surface border border-border rounded-xl shadow-lg overflow-hidden">
                    <div className="flex items-center gap-2 px-3 py-2 border-b border-border min-w-0">
                        <Search size={13} className="text-text-muted shrink-0" />
                        <input
                            ref={(el) => el?.focus({ preventScroll: true })}
                            type="text"
                            placeholder={searchPlaceholder}
                            value={query}
                            onChange={(e) => setQuery(e.target.value)}
                            className="!w-auto flex-1 min-w-0 !p-0 !m-0 !border-0 !rounded-none !shadow-none !ring-0 !bg-transparent !outline-none focus:!ring-0 focus:!border-0 text-sm text-text-primary placeholder:text-text-muted"
                        />
                    </div>

                    <div className="flex items-center justify-between px-3 py-1.5 border-b border-border text-xs">
                        <button
                            type="button"
                            onClick={selectAllFiltered}
                            disabled={filtered.length === 0}
                            className="font-semibold text-primary hover:underline disabled:opacity-40"
                        >
                            Select all
                        </button>
                        <button
                            type="button"
                            onClick={() => onChange([])}
                            disabled={!active}
                            className="font-semibold text-text-muted hover:text-danger disabled:opacity-40"
                        >
                            Clear
                        </button>
                    </div>

                    <ul className="max-h-52 overflow-y-auto py-1">
                        {filtered.length === 0 && (
                            <li className="px-3 py-3 text-xs text-text-muted text-center">
                                {options.length === 0 ? emptyText : "No matches."}
                            </li>
                        )}
                        {filtered.map((o) => {
                            const checked = value.includes(o.value);
                            return (
                                <li key={o.value}>
                                    <button
                                        type="button"
                                        onClick={() => toggle(o.value)}
                                        className="w-full flex items-center gap-2.5 px-3 py-2 text-sm hover:bg-primary-light transition-colors text-left"
                                    >
                                        <span
                                            className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-colors ${checked ? "bg-primary border-primary" : "border-border bg-surface"}`}
                                        >
                                            {checked && <Check size={10} className="text-white" />}
                                        </span>
                                        {showAvatar && (
                                            <span className="w-6 h-6 rounded-full flex items-center justify-center text-[0.55rem] font-bold text-white bg-gradient-to-br from-primary to-violet-500 shrink-0">
                                                {initials(o.label)}
                                            </span>
                                        )}
                                        <span className="text-text-primary flex-1 truncate">
                                            {o.label}
                                        </span>
                                        {o.sub && (
                                            <span className="text-[0.65rem] text-text-muted capitalize shrink-0">
                                                {o.sub}
                                            </span>
                                        )}
                                    </button>
                                </li>
                            );
                        })}
                    </ul>
<div className="flex justify-end px-3 py-1.5 border-t border-border">
    <button type="button" onClick={() => setOpen(false)} className="text-xs font-semibold text-primary hover:underline">Done</button>
</div>
                </div>
            )}
        </div>
    );
}
