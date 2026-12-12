"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown, Check, Search } from "lucide-react";

// ─── Context ────────────────────────────────────────────────────────────────

const Ctx = createContext(null);

function useMultiSelect() {
    const ctx = useContext(Ctx);
    if (!ctx) throw new Error("MultiSelect subcomponent used outside <MultiSelect>");
    return ctx;
}

// ─── Root ────────────────────────────────────────────────────────────────────

/**
 * @param value           string[]            — controlled selected values
 * @param onChange        (string[]) => void
 * @param onCreateOption  (inputText) => void — optional, enables CreateRow
 */
export default function MultiSelect({ value = [], onChange, onCreateOption, children }) {
    const [open, setOpen] = useState(false);
    const [query, setQuery] = useState("");
    const [registry, setRegistry] = useState([]); // [{ value, label }] built from Item mounts
    const ref = useRef(null);

    const register = useCallback((item) => {
        setRegistry((prev) => prev.some((r) => r.value === item.value) ? prev : [...prev, item]);
    }, []);

    const unregister = useCallback((itemValue) => {
        setRegistry((prev) => prev.filter((r) => r.value !== itemValue));
    }, []);

    // close on outside click or Escape
    useEffect(() => {
        if (!open) { setQuery(""); return; }
        function onMouse(e) { if (ref.current && !ref.current.contains(e.target)) setOpen(false); }
        function onKey(e) { if (e.key === "Escape") setOpen(false); }
        document.addEventListener("mousedown", onMouse, true);
        document.addEventListener("keydown", onKey);
        return () => { document.removeEventListener("mousedown", onMouse, true); document.removeEventListener("keydown", onKey); };
    }, [open]);

    const filtered = useMemo(
        () => registry.filter((o) => !query || o.label.toLowerCase().includes(query.toLowerCase())),
        [registry, query]
    );

    function toggle(v) {
        onChange(value.includes(v) ? value.filter((x) => x !== v) : [...value, v]);
    }

    function selectAllFiltered() {
        onChange(Array.from(new Set([...value, ...filtered.map((o) => o.value)])));
    }

    return (
        <Ctx.Provider value={{ open, setOpen, query, setQuery, registry, filtered, value, onChange, toggle, selectAllFiltered, onCreateOption, register, unregister }}>
            <div ref={ref} className="relative">
                {children}
            </div>
        </Ctx.Provider>
    );
}

// ─── Trigger ─────────────────────────────────────────────────────────────────

function Trigger({ label, placeholder = "All", className = "" }) {
    const { open, setOpen, value, registry } = useMultiSelect();
    const active = value.length > 0;

    const summary =
        value.length === 0
            ? placeholder
            : value.length === 1
              ? (registry.find((o) => o.value === value[0])?.label ?? value[0])
              : `${value.length} selected`;

    return (
        <div>
            {label && (
                <label className="block text-xs font-semibold text-text-secondary mb-1">
                    {label}
                </label>
            )}
            <button
                type="button"
                onClick={() => setOpen((o) => !o)}
                className={`w-full flex items-center justify-between gap-2 rounded-xl border bg-surface text-sm px-3 py-2 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all ${active ? "border-primary text-primary" : "border-border text-text-primary"} ${className}`}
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
        </div>
    );
}

// ─── Dropdown shell ───────────────────────────────────────────────────────────

function Dropdown({ children, className = "" }) {
    const { open } = useMultiSelect();
    if (!open) return null;
    return (
        <div className={`absolute left-0 top-full z-50 mt-1 w-full min-w-[240px] max-w-[92vw] bg-surface border border-border rounded-xl shadow-lg overflow-hidden ${className}`}>
            {children}
        </div>
    );
}

// ─── Search bar ───────────────────────────────────────────────────────────────

function SearchBar({ placeholder = "Search…" }) {
    const { query, setQuery } = useMultiSelect();
    return (
        <div className="flex items-center gap-2 px-3 py-2 border-b border-border min-w-0">
            <Search size={13} className="text-text-muted shrink-0" />
            <input
                ref={(el) => el?.focus({ preventScroll: true })}
                type="text"
                placeholder={placeholder}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="!w-auto flex-1 min-w-0 !p-0 !m-0 !border-0 !rounded-none !shadow-none !ring-0 !bg-transparent !outline-none focus:!ring-0 focus:!border-0 text-sm text-text-primary placeholder:text-text-muted"
            />
        </div>
    );
}

// ─── Select-all / Clear bar ───────────────────────────────────────────────────

function Actions() {
    const { filtered, value, onChange, selectAllFiltered } = useMultiSelect();
    const active = value.length > 0;
    return (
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
    );
}

// ─── Create option row ────────────────────────────────────────────────────────

/**
 * Shows "Create <query>" when query matches no registered item.
 * Calls onCreateOption(query) — caller decides value/label/persistence.
 * Renders nothing if onCreateOption is not set or query is empty.
 */
function CreateRow({ label = "Create" }) {
    const { query, filtered, onCreateOption, setOpen, setQuery } = useMultiSelect();
    const noMatch = query.trim() && filtered.length === 0;
    if (!onCreateOption || !noMatch) return null;

    function handleCreate() {
        onCreateOption(query.trim());
        setQuery("");
        setOpen(false);
    }

    return (
        <div className="border-t border-border px-3 py-2">
            <button
                type="button"
                onClick={handleCreate}
                className="w-full flex items-center gap-2 text-sm text-primary hover:underline text-left"
            >
                <span className="font-semibold">+</span>
                <span>{label} "<span className="font-medium">{query.trim()}</span>"</span>
            </button>
        </div>
    );
}

// ─── List ─────────────────────────────────────────────────────────────────────

/**
 * Wraps the scrollable list. Hides items that don't match the current query
 * by passing `filtered` (a Set of matching values) down via context so each
 * Item can hide itself — no render-prop needed.
 */

const ListCtx = createContext(null);

function List({ children, emptyText = "No options.", className = "" }) {
    const { filtered, registry } = useMultiSelect();
    const visibleSet = useMemo(() => new Set(filtered.map((o) => o.value)), [filtered]);
    const isEmpty = filtered.length === 0;

    return (
        <ListCtx.Provider value={visibleSet}>
            <ul className={`max-h-52 overflow-y-auto py-1 ${className}`}>
                {isEmpty && (
                    <li className="px-3 py-3 text-xs text-text-muted text-center">
                        {registry.length === 0 ? emptyText : "No matches."}
                    </li>
                )}
                {children}
            </ul>
        </ListCtx.Provider>
    );
}

// ─── Item ─────────────────────────────────────────────────────────────────────

/**
 * Self-registers with the root on mount via { value, label }.
 * `label` is used for search filtering and trigger summary.
 * Children define the visual layout — put anything inside.
 */
function Item({ value: itemValue, label, children }) {
    const { value, toggle, register, unregister } = useMultiSelect();
    const visibleSet = useContext(ListCtx);
    const checked = value.includes(itemValue);

    useEffect(() => {
        register({ value: itemValue, label });
        return () => unregister(itemValue);
    }, [itemValue, label, register, unregister]);

    // hide when filtered out (visibleSet is null outside a List — show by default)
    if (visibleSet && !visibleSet.has(itemValue)) return null;

    return (
        <li>
            <button
                type="button"
                onClick={() => toggle(itemValue)}
                className="w-full flex items-center gap-2.5 px-3 py-2 text-sm hover:bg-primary-light transition-colors text-left"
            >
                <span
                    className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-colors ${checked ? "bg-primary border-primary" : "border-border bg-surface"}`}
                >
                    {checked && <Check size={10} className="text-white" />}
                </span>
                {children}
            </button>
        </li>
    );
}

// ─── Done bar ─────────────────────────────────────────────────────────────────

function Done({ label = "Done" }) {
    const { setOpen } = useMultiSelect();
    return (
        <div className="flex justify-end px-3 py-1.5 border-t border-border">
            <button type="button" onClick={() => setOpen(false)} className="text-xs font-semibold text-primary hover:underline">{label}</button>
        </div>
    );
}

// ─── Attach subcomponents ────────────────────────────────────────────────────

MultiSelect.Trigger = Trigger;
MultiSelect.Dropdown = Dropdown;
MultiSelect.Search = SearchBar;
MultiSelect.Actions = Actions;
MultiSelect.CreateRow = CreateRow;
MultiSelect.List = List;
MultiSelect.Item = Item;
MultiSelect.Done = Done;
