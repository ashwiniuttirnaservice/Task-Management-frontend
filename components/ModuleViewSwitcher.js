"use client";

import { MODULE_VIEWS } from "@/lib/moduleTree";

const LABELS = { tree: "Tree", path: "Path", cards: "Cards", diagram: "Diagram" };

// Tree | Path | Cards | Diagram.
// From `sm` up: a segmented control of real buttons (`view-<name>`, aria-pressed).
// Below `sm`: a labelled <select> ("Module view", `view-select`, options `view-option-<name>`);
// both are inside the `view-switcher` wrapper and only one is displayed at a time.
export default function ModuleViewSwitcher({ view, onChange }) {
    return (
        <div data-testid="view-switcher" className="inline-flex">
            <div
                role="group"
                aria-label="Module view"
                className="hidden sm:inline-flex rounded-xl border border-border bg-bg p-0.5"
            >
                {MODULE_VIEWS.map((key) => (
                    <button
                        key={key}
                        type="button"
                        aria-pressed={view === key}
                        data-testid={`view-${key}`}
                        onClick={() => onChange(key)}
                        className={`px-3 py-1 min-h-[36px] lg:min-h-0 rounded-[10px] text-xs font-semibold transition-colors ${
                            view === key
                                ? "bg-primary text-white shadow-sm"
                                : "text-text-secondary hover:text-primary"
                        }`}
                    >
                        {LABELS[key]}
                    </button>
                ))}
            </div>
            <label className="sm:hidden inline-flex items-center gap-2 text-xs font-semibold text-text-secondary">
                Module view
                <select
                    data-testid="view-select"
                    value={view}
                    onChange={(e) => onChange(e.target.value)}
                    className="min-h-[40px] rounded-lg border border-border bg-surface px-2 text-sm font-medium text-text-primary"
                >
                    {MODULE_VIEWS.map((key) => (
                        <option key={key} value={key} data-testid={`view-option-${key}`}>
                            {LABELS[key]}
                        </option>
                    ))}
                </select>
            </label>
        </div>
    );
}
