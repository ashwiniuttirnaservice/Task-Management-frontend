"use client";

import { useState } from "react";
import { ChevronDown, ChevronRight } from "lucide-react";
import { countNodes, statsOf } from "@/lib/moduleTree";

// Org-chart connectors drawn with CSS borders only (no SVG / chart library).
const CSS = `
.mdiag, .mdiag ul { display: flex; justify-content: center; margin: 0; padding: 0; list-style: none; position: relative; }
.mdiag ul { padding-top: 20px; }
.mdiag li { text-align: center; position: relative; padding: 20px 6px 0; list-style: none; }
.mdiag > li { padding-top: 0; }
.mdiag li::before, .mdiag li::after { content: ""; position: absolute; top: 0; right: 50%; width: 50%; height: 20px; border-top: 2px solid var(--mdiag-line, #cbd5e1); }
.mdiag li::after { right: auto; left: 50%; border-left: 2px solid var(--mdiag-line, #cbd5e1); }
.mdiag > li::before, .mdiag > li::after { display: none; }
.mdiag li:only-child::before, .mdiag li:only-child::after { display: none; }
.mdiag li:only-child { padding-top: 20px; }
.mdiag li:first-child::before, .mdiag li:last-child::after { border: 0 none; }
.mdiag li:last-child::before { border-right: 2px solid var(--mdiag-line, #cbd5e1); border-radius: 0 6px 0 0; }
.mdiag li:first-child::after { border-radius: 6px 0 0 0; }
.mdiag ul::before { content: ""; position: absolute; top: 0; left: 50%; height: 20px; border-left: 2px solid var(--mdiag-line, #cbd5e1); }
`;

function DiagramNode({ node, selected, onSelect, collapsed, toggle }) {
    const { total, done, pct } = statsOf(node);
    const kids = node.children ?? [];
    const isCollapsed = collapsed.has(node._id);
    const isSelected = selected === node._id;
    return (
        <li data-testid={`diagram-li-${node.name}`}>
            <div
                data-testid={`diagram-node-${node.name}`}
                data-selected={isSelected ? "true" : "false"}
                className={`relative inline-block w-32 rounded-xl border bg-surface p-2 text-left align-top ${
                    isSelected ? "ring-2 ring-primary border-primary" : "border-border"
                }`}
                style={{ borderTop: `3px solid ${node.color || "#94a3b8"}` }}
            >
                <button
                    type="button"
                    onClick={() => onSelect(node._id)}
                    aria-pressed={isSelected}
                    aria-label={`${node.name}, ${done} of ${total} tasks done`}
                    className="block w-full text-left"
                >
                    <span className="block text-xs font-semibold text-text-primary truncate">{node.name}</span>
                    <span className="block text-[11px] text-text-secondary" data-testid="diagram-stats">
                        {done}/{total} done
                    </span>
                    <span className="mt-1 block h-1 rounded-full bg-border overflow-hidden">
                        <span
                            className="block h-full rounded-full bg-primary"
                            style={{ width: `${pct}%`, background: node.color || undefined }}
                        />
                    </span>
                </button>
                {kids.length > 0 && (
                    <button
                        type="button"
                        data-testid={`diagram-toggle-${node.name}`}
                        aria-expanded={!isCollapsed}
                        aria-label={`${isCollapsed ? "Show" : "Hide"} submodules of ${node.name}`}
                        onClick={() => toggle(node._id)}
                        className="mt-1 inline-flex items-center gap-0.5 text-[10px] font-semibold text-text-muted hover:text-primary"
                    >
                        {isCollapsed ? <ChevronRight size={10} /> : <ChevronDown size={10} />}
                        {isCollapsed
                            ? `${kids.reduce((n, c) => n + countNodes(c), 0)} hidden`
                            : `${kids.length} submodule${kids.length !== 1 ? "s" : ""}`}
                    </button>
                )}
            </div>
            {kids.length > 0 && !isCollapsed && (
                <ul>
                    {kids.map((c) => (
                        <DiagramNode
                            key={c._id}
                            node={c}
                            selected={selected}
                            onSelect={onSelect}
                            collapsed={collapsed}
                            toggle={toggle}
                        />
                    ))}
                </ul>
            )}
        </li>
    );
}

// Diagram view: the whole module hierarchy as an org chart under the project node.
export default function ModuleDiagramView({ tree, selected, onSelect, projectName, isAdmin }) {
    const [collapsed, setCollapsed] = useState(() => new Set());
    const toggle = (id) =>
        setCollapsed((prev) => {
            const next = new Set(prev);
            next.has(id) ? next.delete(id) : next.add(id);
            return next;
        });

    if (tree.length === 0) {
        return (
            <p data-testid="diagram-empty" className="text-sm text-text-muted py-4">
                This project has no modules to show. Archived modules are hidden.
                {isAdmin && " To add one, switch to the Tree view."}
            </p>
        );
    }

    const total = tree.reduce((n, m) => n + (m.taskCount ?? 0), 0);
    const done = tree.reduce((n, m) => n + Math.min(m.doneCount ?? 0, m.taskCount ?? 0), 0);
    const root = { _id: "__project__", name: projectName, color: "#64748b", taskCount: total, doneCount: done, children: tree };

    return (
        <div data-testid="diagram-view">
            <style>{CSS}</style>
            <div data-testid="diagram-scroll" className="overflow-x-auto pb-2">
                <ul className="mdiag w-max min-w-full">
                    <DiagramNode
                        node={root}
                        selected={selected ?? "__project__"}
                        onSelect={(id) => onSelect(id === "__project__" ? null : id)}
                        collapsed={collapsed}
                        toggle={toggle}
                    />
                </ul>
            </div>
        </div>
    );
}
