"use client";

import { useQuery } from "@tanstack/react-query";
import { FolderTree, AlertTriangle } from "lucide-react";
import { api } from "@/lib/api";

// All-time progress per module (parents include their submodules)
export default function ModuleReport() {
    const { data, isLoading, isError, error } = useQuery({
        queryKey: ["report", "modules"],
        queryFn: () => api.getModuleReport(),
        staleTime: 0,
    });
    const rows = data?.modules ?? [];

    return (
        <div className="bg-surface border border-border rounded-2xl shadow-sm overflow-hidden mt-4">
            <div className="flex items-center gap-2 px-4 py-3 border-b border-border">
                <FolderTree size={15} className="text-text-muted" />
                <h3 className="text-sm font-semibold text-text-primary">By module</h3>
                <span className="text-xs text-text-muted">all time · parents include submodules</span>
            </div>
            <div className="overflow-x-auto">
                <table className="w-full text-sm" data-testid="module-report">
                    <thead>
                        <tr className="text-left text-[11px] uppercase tracking-wide text-text-secondary">
                            <th className="px-4 py-2 font-semibold">Module</th>
                            <th className="px-3 py-2 font-semibold text-right">Total</th>
                            <th className="px-3 py-2 font-semibold text-right">Done</th>
                            <th className="px-3 py-2 font-semibold text-right">In progress</th>
                            <th className="px-3 py-2 font-semibold text-right">Pending</th>
                            <th className="px-3 py-2 font-semibold text-right">Overdue</th>
                            <th className="px-4 py-2 font-semibold w-40">Completion</th>
                        </tr>
                    </thead>
                    <tbody>
                        {isLoading && (
                            <tr>
                                <td colSpan={7} className="px-4 py-6 text-center text-text-muted">
                                    Loading…
                                </td>
                            </tr>
                        )}
                        {isError && (
                            <tr>
                                <td colSpan={7} className="px-4 py-6 text-center text-danger">
                                    {error?.message || "Could not load the module report."}
                                </td>
                            </tr>
                        )}
                        {!isLoading && !isError && rows.length === 0 && (
                            <tr>
                                <td colSpan={7} className="px-4 py-6 text-center text-text-muted">
                                    No tasks are assigned to modules yet.
                                </td>
                            </tr>
                        )}
                        {rows.map((r) => (
                            <tr key={r.moduleId} className="border-t border-border/60" data-row={r.path.join(" / ")}>
                                <td className="px-4 py-2" style={{ paddingLeft: 16 + r.depth * 14 }}>
                                    <span className="font-medium text-text-primary">{r.name}</span>
                                    {r.projectName && (
                                        <span className="ml-2 text-[11px] text-text-muted">{r.projectName}</span>
                                    )}
                                </td>
                                <td className="px-3 py-2 text-right tabular-nums">{r.total}</td>
                                <td className="px-3 py-2 text-right tabular-nums">{r.completed}</td>
                                <td className="px-3 py-2 text-right tabular-nums">{r.inProgress}</td>
                                <td className="px-3 py-2 text-right tabular-nums">{r.pending}</td>
                                <td className="px-3 py-2 text-right tabular-nums">
                                    {r.overdue > 0 ? (
                                        <span className="inline-flex items-center gap-1 text-danger font-semibold">
                                            <AlertTriangle size={11} />
                                            {r.overdue}
                                        </span>
                                    ) : (
                                        0
                                    )}
                                </td>
                                <td className="px-4 py-2">
                                    <div className="flex items-center gap-2">
                                        <div className="flex-1 h-1.5 rounded-full bg-border overflow-hidden">
                                            <div className="h-full bg-green-500" style={{ width: `${r.rate}%` }} />
                                        </div>
                                        <span className="text-xs tabular-nums text-text-secondary w-9 text-right">
                                            {r.rate}%
                                        </span>
                                    </div>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
