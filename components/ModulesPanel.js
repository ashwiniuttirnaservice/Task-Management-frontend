"use client";

import { ChevronDown, ChevronUp, FolderTree } from "lucide-react";
import useStoredState from "@/lib/useStoredState";

export const PANEL_KEY = "taskpilot_module_panel";

// Bounded, collapsible wrapper for the Path / Cards / Diagram views, so the task list below it
// is never pushed off the first screen. Collapsed state is remembered (open | closed).
// `scroll` = false when the child already owns its own scroll container (the Diagram).
export default function ModulesPanel({ view, scroll = true, children }) {
    const [state, setState] = useStoredState(PANEL_KEY, "open", (v) => v === "open" || v === "closed");
    const open = state !== "closed";
    const bodyId = `modules-panel-body-${view}`;

    return (
        <div
            data-testid={`module-view-${view}`}
            data-panel-open={open ? "true" : "false"}
            className="bg-surface border border-border rounded-2xl shadow-sm min-w-0"
        >
            <div className="flex items-center gap-2 px-4 py-2">
                <h3 className="flex items-center gap-1.5 text-sm font-semibold text-text-primary">
                    <FolderTree size={14} className="text-text-muted" />
                    Modules
                </h3>
                <button
                    type="button"
                    data-testid="modules-panel-toggle"
                    aria-expanded={open}
                    aria-controls={bodyId}
                    onClick={() => setState(open ? "closed" : "open")}
                    className="ml-auto inline-flex items-center gap-1 min-h-[36px] px-2.5 rounded-lg border border-border text-xs font-semibold text-text-secondary hover:text-primary hover:border-primary"
                >
                    {open ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
                    {open ? "Hide modules" : "Show modules"}
                </button>
            </div>
            <div
                id={bodyId}
                data-testid="modules-panel-body"
                hidden={!open}
                className={`px-4 pb-4 ${scroll ? "max-h-[min(420px,50vh)] overflow-auto" : ""}`}
            >
                {children}
            </div>
        </div>
    );
}
