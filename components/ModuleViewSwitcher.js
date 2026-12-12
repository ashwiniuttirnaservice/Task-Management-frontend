"use client";

const LABELS = { tree: "Tree", path: "Path", cards: "Cards", diagram: "Diagram" };

// Segmented control: Tree | Path | Cards | Diagram
export default function ModuleViewSwitcher({ view, onChange }) {
    return (
        <div
            role="group"
            aria-label="Module view"
            className="inline-flex rounded-xl border border-border bg-bg p-0.5"
            data-testid="view-switcher"
        >
            {Object.entries(LABELS).map(([key, label]) => (
                <button
                    key={key}
                    type="button"
                    aria-pressed={view === key}
                    data-testid={`view-${key}`}
                    onClick={() => onChange(key)}
                    className={`px-3 py-1 rounded-[10px] text-xs font-semibold transition-colors ${
                        view === key
                            ? "bg-primary text-white shadow-sm"
                            : "text-text-secondary hover:text-primary"
                    }`}
                >
                    {label}
                </button>
            ))}
        </div>
    );
}
