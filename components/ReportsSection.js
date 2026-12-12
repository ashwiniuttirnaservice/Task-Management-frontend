"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useUI } from "@/context/UIContext";
import { api } from "@/lib/api";
import { formatDate, isOverdue, computeStats } from "@/lib/helpers";
import { exportTasksToExcel } from "@/lib/excelExport";
import { FileSpreadsheet, Printer, AlertTriangle } from "lucide-react";
import ModuleReport from "@/components/ModuleReport";

const PRIORITY_CLS = {
    High: "bg-danger-light text-danger border border-danger/20",
    Medium: "bg-amber-light text-amber border border-amber/20",
    Low: "bg-teal-light text-teal border border-teal/20",
};

const STATUS_CLS = {
    Pending: "bg-amber-light text-amber border border-amber/20",
    "In Progress": "bg-blue-light text-blue border border-blue/20",
    Completed: "bg-teal-light text-teal border border-teal/20",
};

export default function ReportsSection({ initialData = null }) {
    const [reportMode, setReportMode] = useState("daily");
    const { showToast } = useUI();

    const { data: queryData } = useQuery({
        queryKey: ["report", reportMode],
        queryFn: () => api.getReport(reportMode),
        initialData: reportMode === "daily" ? initialData : undefined,
        staleTime: 0,
    });

    const data = queryData?.tasks || [];
    const stats = queryData?.stats || computeStats([]);

    const today = new Date();
    let rangeTitle = "Daily Report";
    let rangeLabel = today.toLocaleDateString("en-IN", {
        weekday: "long",
        day: "2-digit",
        month: "long",
        year: "numeric",
    });

    if (reportMode === "weekly") {
        const start = new Date(today);
        start.setDate(today.getDate() - today.getDay());
        const end = new Date(start);
        end.setDate(start.getDate() + 6);
        rangeTitle = "Weekly Report";
        rangeLabel = `${start.toLocaleDateString("en-IN", { day: "2-digit", month: "short" })} – ${end.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}`;
    }

    function handleExport() {
        if (!data.length) {
            showToast("No tasks in this report period.", "info");
            return;
        }
        const label = reportMode === "daily" ? "Daily" : "Weekly";
        exportTasksToExcel(
            data,
            `TaskPilot_${label}Report_${new Date().toISOString().split("T")[0]}.xlsx`,
            `${label} Report`
        );
        showToast(`${label} report exported to Excel.`);
    }

    const miniStats = [
        { label: "Tasks in range", value: stats.total },
        { label: "Completed", value: stats.completed },
        { label: "Pending", value: stats.pending },
        { label: "Completion rate", value: `${stats.rate}%` },
    ];

    return (
        <section>
            <div className="bg-surface border border-border rounded-2xl shadow-sm p-5">
                {/* Panel header */}
                <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
                    <h2 className="text-base font-semibold text-text-primary font-display">
                        Team Reports
                    </h2>
                    <div className="flex items-center gap-2 flex-wrap">
                        {/* Daily / Weekly toggle */}
                        <div className="flex rounded-xl border border-border overflow-hidden text-sm font-semibold">
                            {["daily", "weekly"].map((mode) => (
                                <button
                                    key={mode}
                                    onClick={() => setReportMode(mode)}
                                    className={`px-4 py-2 transition-colors ${
                                        reportMode === mode
                                            ? "bg-primary text-white"
                                            : "bg-surface text-text-secondary hover:bg-primary-light hover:text-primary"
                                    }`}
                                >
                                    {mode.charAt(0).toUpperCase() + mode.slice(1)}
                                </button>
                            ))}
                        </div>

                        <button
                            onClick={handleExport}
                            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-teal to-teal-500 text-white text-sm font-semibold hover:-translate-y-px transition-all"
                        >
                            <FileSpreadsheet size={15} />
                            <span className="hidden md:inline">Export Excel</span>
                        </button>

                        <button
                            onClick={() => window.print()}
                            className="flex items-center gap-1.5 px-4 py-2 rounded-xl border border-border bg-surface text-text-secondary text-sm font-semibold hover:bg-primary-light hover:text-primary hover:border-primary transition-colors"
                        >
                            <Printer size={15} />
                            <span className="hidden md:inline">Print</span>
                        </button>
                    </div>
                </div>

                <div id="reportPrintable">
                    {/* Range heading */}
                    <div className="mb-4">
                        <h3 className="text-sm font-semibold text-text-primary">
                            {rangeTitle} —{" "}
                            <span className="font-normal text-text-secondary">{rangeLabel}</span>
                        </h3>
                        <p className="text-xs text-text-muted mt-0.5">
                            Generated by TaskPilot — internal task tracking system
                        </p>
                    </div>

                    {/* Mini stats */}
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-5">
                        {miniStats.map(({ label, value }) => (
                            <div
                                key={label}
                                className="bg-surface border border-border rounded-xl p-3.5 text-center"
                            >
                                <span className="block font-mono text-2xl font-bold text-text-primary leading-none">
                                    {value}
                                </span>
                                <small className="text-xs text-text-secondary mt-1 block">
                                    {label}
                                </small>
                            </div>
                        ))}
                    </div>

                    {/* Table */}
                    <div className="overflow-x-auto rounded-xl border border-border">
                        <table className="w-full text-sm text-text-primary">
                            <thead>
                                <tr className="border-b border-border bg-surface">
                                    {[
                                        "Employee",
                                        "Project",
                                        "Task",
                                        "Priority",
                                        "Status",
                                        "Deadline",
                                    ].map((h) => (
                                        <th
                                            key={h}
                                            className="px-3 py-2.5 text-left text-xs font-semibold text-text-secondary uppercase tracking-wide whitespace-nowrap"
                                        >
                                            {h}
                                        </th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody>
                                {data.length ? (
                                    data.map((t) => (
                                        <tr
                                            key={t._id}
                                            className="border-b border-border last:border-0 hover:bg-surface transition-colors"
                                        >
                                            <td className="px-3 py-3">
                                                {(t.assignedMembers || [])
                                                    .map((m) =>
                                                        typeof m === "object" ? m.name : m
                                                    )
                                                    .join(", ") || "—"}
                                            </td>
                                            <td className="px-3 py-3 text-text-secondary">
                                                {t.projectName || "—"}
                                            </td>
                                            <td className="px-3 py-3 font-medium">{t.title}</td>
                                            <td className="px-3 py-3">
                                                <span
                                                    className={`inline-block text-xs font-semibold px-2.5 py-1 rounded-full ${PRIORITY_CLS[t.priority] ?? ""}`}
                                                >
                                                    {t.priority}
                                                </span>
                                            </td>
                                            <td className="px-3 py-3">
                                                <span
                                                    className={`inline-block text-xs font-semibold px-2.5 py-1 rounded-full ${STATUS_CLS[t.status] ?? ""}`}
                                                >
                                                    {t.status}
                                                </span>
                                            </td>
                                            <td
                                                className={`px-3 py-3 ${isOverdue(t) ? "text-danger font-semibold" : ""}`}
                                            >
                                                {formatDate(t.deadline)}
                                                {isOverdue(t) && (
                                                    <AlertTriangle
                                                        size={11}
                                                        className="inline ml-1"
                                                    />
                                                )}
                                            </td>
                                        </tr>
                                    ))
                                ) : (
                                    <tr>
                                        <td
                                            colSpan={6}
                                            className="px-3 py-8 text-center text-sm text-text-muted"
                                        >
                                            No tasks in this period.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            <ModuleReport />
        </section>
    );
}
