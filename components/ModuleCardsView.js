"use client";

import { findNode, countNodes, statsOf } from "@/lib/moduleTree";
import OverdueBadge from "@/components/OverdueBadge";

const MAX_LEVELS = 3; // card levels shown; anything deeper becomes a "+N more" chip

function tint(color, alpha) {
    return /^#[0-9a-f]{6}$/i.test(color || "") ? `${color}${alpha}` : undefined;
}

function ModuleCard({ node, level, selected, onSelect }) {
    const { total, done, overdue, pct } = statsOf(node);
    const kids = node.children ?? [];
    const hidden = level >= MAX_LEVELS ? kids.reduce((n, c) => n + countNodes(c), 0) : 0;
    const isSelected = selected === node._id;
    return (
        <div
            data-testid={`cards-card-${node.name}`}
            data-level={level}
            className={`rounded-xl border p-2.5 min-w-0 ${isSelected ? "ring-2 ring-primary" : ""}`}
            style={{
                background: tint(node.color, level === 1 ? "14" : "0d"),
                borderColor: tint(node.color, "55") || undefined,
            }}
        >
            <button
                type="button"
                onClick={() => onSelect(node._id)}
                aria-pressed={isSelected}
                aria-label={`${node.name}, ${total} task${total !== 1 ? "s" : ""}, ${done} done${overdue ? `, ${overdue} overdue` : ""}`}
                className="w-full text-left"
            >
                <span className="flex items-center gap-2">
                    <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ background: node.color || "#94a3b8" }}
                    />
                    <span className="text-sm font-semibold text-text-primary truncate">{node.name}</span>
                    <span className="ml-auto text-[11px] text-text-secondary shrink-0" data-testid="cards-stats">
                        {done}/{total} done
                    </span>
                </span>
                {overdue > 0 && (
                    <span className="mt-1 flex">
                        <OverdueBadge count={overdue} />
                    </span>
                )}
                <span className="mt-1.5 block h-1 rounded-full bg-border overflow-hidden">
                    <span
                        className="block h-full rounded-full bg-primary"
                        style={{ width: `${pct}%`, background: node.color || undefined }}
                    />
                </span>
            </button>

            {level < MAX_LEVELS && kids.length > 0 && (
                <div className="mt-2 space-y-1.5">
                    {kids.map((c) => (
                        <ModuleCard key={c._id} node={c} level={level + 1} selected={selected} onSelect={onSelect} />
                    ))}
                </div>
            )}
            {hidden > 0 && (
                <button
                    type="button"
                    data-testid={`cards-more-${node.name}`}
                    onClick={() => onSelect(node._id)}
                    className="mt-2 inline-flex px-2 py-0.5 rounded-full bg-border text-[11px] font-semibold text-text-secondary hover:text-primary"
                >
                    +{hidden} more
                </button>
            )}
        </div>
    );
}

// Cards view: the selected module's subtree (or the whole project) as nested, colour-tinted cards.
export default function ModuleCardsView({ tree, selected, onSelect, isAdmin }) {
    const current = selected ? findNode(tree, selected) : null;
    const roots = current ? ((current.children ?? []).length ? current.children : [current]) : tree;

    return (
        <div data-testid="cards-view" className="space-y-3">
            <h3 className="text-sm font-semibold text-text-primary">
                {current ? `Submodules of ${current.name}` : "All modules"}
            </h3>
            {roots.length === 0 ? (
                <p data-testid="cards-empty" className="text-sm text-text-muted py-4">
                    This project has no modules to show. Archived modules are hidden.
                    {isAdmin && " To add one, switch to the Tree view."}
                </p>
            ) : (
                <div className="grid gap-3 grid-cols-1 md:grid-cols-2 xl:grid-cols-3 items-start">
                    {roots.map((m) => (
                        <ModuleCard key={m._id} node={m} level={1} selected={selected} onSelect={onSelect} />
                    ))}
                </div>
            )}
        </div>
    );
}
