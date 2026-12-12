"use client";

import { ArrowUp, ChevronRight } from "lucide-react";
import { findNode, pathTo, statsOf } from "@/lib/moduleTree";
import OverdueBadge from "@/components/OverdueBadge";

// Path view: shows the children of the selected module (or the top-level modules when
// nothing is selected) as cards. Clicking a card goes one level deeper.
export default function ModulePathView({ tree, selected, onSelect, isAdmin }) {
    const current = selected ? findNode(tree, selected) : null;
    const items = current ? current.children ?? [] : tree;
    const trail = selected ? pathTo(tree, selected) : [];
    const parentId = trail.length > 1 ? trail[trail.length - 2]._id : null;

    return (
        <div data-testid="path-view" className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-sm font-semibold text-text-primary">
                    {current ? `Submodules of ${current.name}` : "Top-level modules"}
                </h3>
                {current && (
                    <button
                        type="button"
                        data-testid="path-up"
                        onClick={() => onSelect(parentId)}
                        className="ml-auto inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-border text-xs font-semibold text-text-secondary hover:text-primary hover:border-primary"
                    >
                        <ArrowUp size={12} />
                        {parentId ? "Up one level" : "Up to all modules"}
                    </button>
                )}
            </div>

            {items.length === 0 ? (
                <p data-testid="path-empty" className="text-sm text-text-muted py-4">
                    {current
                        ? `No submodules in ${current.name}.`
                        : "This project has no modules to show. Archived modules are hidden."}
                    {isAdmin && " To add one, switch to the Tree view."}
                </p>
            ) : (
                <div className="grid gap-3 grid-cols-1 sm:grid-cols-2 xl:grid-cols-3">
                    {items.map((m) => {
                        const { total, done, overdue, pct } = statsOf(m);
                        const subs = (m.children ?? []).length;
                        return (
                            <button
                                key={m._id}
                                type="button"
                                data-testid={`path-card-${m.name}`}
                                onClick={() => onSelect(m._id)}
                                className="text-left bg-bg border border-border rounded-xl p-3 border-l-4 hover:border-primary hover:shadow-sm transition-all"
                                style={{ borderLeftColor: m.color || undefined }}
                            >
                                <div className="flex items-center gap-2">
                                    <span
                                        className="w-2.5 h-2.5 rounded-full shrink-0"
                                        style={{ background: m.color || "#94a3b8" }}
                                    />
                                    <span className="text-sm font-semibold text-text-primary truncate">
                                        {m.name}
                                    </span>
                                    <ChevronRight size={14} className="ml-auto text-text-muted shrink-0" />
                                </div>
                                <p className="mt-1 text-xs text-text-secondary" data-testid="path-card-stats">
                                    {total} task{total !== 1 ? "s" : ""} · {done} done
                                </p>
                                <div className="mt-2 h-1.5 rounded-full bg-border overflow-hidden">
                                    <div
                                        className="h-full rounded-full bg-primary"
                                        style={{ width: `${pct}%`, background: m.color || undefined }}
                                    />
                                </div>
                                <p className="mt-1.5 flex items-center gap-2 text-[11px] text-text-muted">
                                    {subs ? `${subs} submodule${subs !== 1 ? "s" : ""}` : "No submodules"}
                                    <OverdueBadge count={overdue} className="ml-auto" />
                                </p>
                            </button>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
