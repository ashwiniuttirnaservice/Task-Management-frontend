"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { FolderTree, AlertTriangle } from "lucide-react";
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";

const MAX_ROWS = 6;

// Dashboard card: top-level modules (rolled up with their submodules) that need attention first —
// most overdue, then most open work. Reuses the Reports page query, so it shares the cache.
export default function DashboardModules() {
    const { isAdmin } = useAuth();
    const { data, isLoading } = useQuery({
        queryKey: ["report", "modules"],
        queryFn: () => api.getModuleReport(),
        staleTime: 0,
    });

    const all = (data?.modules ?? []).filter((r) => r.depth === 0);
    const rows = [...all]
        .sort((a, b) => b.overdue - a.overdue || b.total - b.completed - (a.total - a.completed))
        .slice(0, MAX_ROWS);

    if (isLoading || all.length === 0) return null; // nothing to show until tasks are in modules

    return (
        <div className="bg-surface border border-border rounded-2xl p-5 shadow-sm mb-4" data-testid="dashboard-modules">
            <div className="flex items-center gap-2 mb-3">
                <FolderTree size={15} className="text-text-muted" />
                <h2 className="text-sm font-semibold text-text-primary font-display">Module progress</h2>
                {all.length > rows.length && (
                    <span className="text-xs text-text-muted">top {rows.length} of {all.length}</span>
                )}
            </div>
            <ul className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-x-6 gap-y-3">
                {rows.map((r) => {
                    const body = (
                        <>
                            <div className="flex items-baseline justify-between gap-2 text-sm">
                                <span className="truncate font-medium text-text-primary">
                                    {r.name}
                                    <span className="ml-2 text-[11px] font-normal text-text-muted">{r.projectName}</span>
                                </span>
                                <span className="shrink-0 text-xs tabular-nums text-text-secondary">
                                    {r.completed}/{r.total}
                                </span>
                            </div>
                            <div className="flex items-center gap-2 mt-1">
                                <div className="flex-1 h-1.5 rounded-full bg-border overflow-hidden">
                                    <div className="h-full bg-green-500" style={{ width: `${r.rate}%` }} />
                                </div>
                                {r.overdue > 0 && (
                                    <span className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-danger">
                                        <AlertTriangle size={10} />
                                        {r.overdue}
                                    </span>
                                )}
                            </div>
                        </>
                    );
                    return (
                        <li key={r.moduleId} data-row={r.name} data-pct={r.rate}>
                            {isAdmin ? (
                                <Link
                                    href={`/projects/${r.projectId}?module=${r.moduleId}`}
                                    className="block rounded-lg hover:bg-border/40 -mx-2 px-2 py-1"
                                >
                                    {body}
                                </Link>
                            ) : (
                                body
                            )}
                        </li>
                    );
                })}
            </ul>
        </div>
    );
}
