"use client";

import { ChevronRight } from "lucide-react";

// Breadcrumb for the context bar: Project › Module › Submodule …
// - nothing selected: just the project name, as plain (non-clickable) text
// - below `md` the middle crumbs collapse into "…" (first + last two stay); the full path is in `title`
export default function ModuleBreadcrumb({ projectName, crumbs, onSelect }) {
    const hasSelection = crumbs.length > 0;
    const fullPath = [projectName, ...crumbs.map((c) => c.name)].join(" › ");
    // crumbs[] excludes the project; the project is "first", so keep the last two module crumbs.
    const keepFrom = Math.max(0, crumbs.length - 2);
    const hasHidden = keepFrom > 0;

    return (
        <nav
            aria-label="Module path"
            data-testid="breadcrumb"
            title={fullPath}
            className="flex min-w-0 flex-1 basis-[14rem] items-center gap-1 text-xs text-text-secondary"
        >
            {hasSelection ? (
                <button
                    type="button"
                    data-testid="crumb-project"
                    onClick={() => onSelect(null)}
                    className="shrink-0 min-h-[36px] lg:min-h-0 font-semibold hover:text-primary max-w-[40%] truncate"
                >
                    {projectName}
                </button>
            ) : (
                <span
                    data-testid="crumb-project"
                    aria-current="page"
                    className="font-semibold text-text-primary truncate"
                >
                    {projectName}
                </span>
            )}
            {hasHidden && (
                <span
                    data-testid="crumb-ellipsis"
                    className="inline-flex items-center gap-1 md:hidden shrink-0"
                    aria-hidden="true"
                >
                    <ChevronRight size={12} className="text-text-muted" />…
                </span>
            )}
            {crumbs.map((c, i) => {
                const last = i === crumbs.length - 1;
                // middle crumbs: hidden below md when the path is longer than project + 2
                const hiddenOnNarrow = i < keepFrom;
                return (
                    <span
                        key={c._id}
                        className={`items-center gap-1 min-w-0 ${hiddenOnNarrow ? "hidden md:inline-flex" : "inline-flex"}`}
                    >
                        <ChevronRight size={12} className="text-text-muted shrink-0" />
                        {last ? (
                            <span
                                aria-current="page"
                                className="font-semibold text-text-primary truncate"
                                data-testid="crumb-current"
                            >
                                {c.name}
                            </span>
                        ) : (
                            <button
                                type="button"
                                data-testid={`crumb-${c.name}`}
                                onClick={() => onSelect(c._id)}
                                className="min-h-[36px] lg:min-h-0 font-semibold hover:text-primary truncate"
                            >
                                {c.name}
                            </button>
                        )}
                    </span>
                );
            })}
        </nav>
    );
}
