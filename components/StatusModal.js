"use client";

import { useState, useEffect, useTransition } from "react";
import { useUI } from "@/context/UIContext";
import { updateTaskStatus } from "@/actions/taskActions";
import { Modal } from "@/components/Modal";
import { RefreshCw, FolderOpen } from "lucide-react";
import { STATUS_META } from "@/lib/taskTheme";

export default function StatusModal() {
    const { statusModalTask, setStatusModalTask, showToast } = useUI();
    const [value, setValue] = useState("Pending");
    const [isPending, startTransition] = useTransition();

    useEffect(() => {
        if (statusModalTask) setValue(statusModalTask.status);
    }, [statusModalTask]);

    function handleUpdate() {
        startTransition(async () => {
            const result = await updateTaskStatus(statusModalTask._id, value);
            if (result.error) showToast?.(result.error, "danger");
            else {
                showToast?.("Status updated.");
                setStatusModalTask(null);
            }
        });
    }

    return (
        <Modal isOpen={!!statusModalTask} onClose={() => setStatusModalTask(null)} size="md">
            <Modal.Header
                title="Update Status"
                icon={RefreshCw}
                onClose={() => setStatusModalTask(null)}
            />
            <Modal.Body>
                {/* Task preview */}
                {statusModalTask &&
                    (() => {
                        const sm = STATUS_META[statusModalTask.status];
                        const StatusIcon = sm?.Icon;
                        return (
                            <div className="mb-4 px-3 py-2.5 rounded-xl border border-border bg-surface">
                                <p className="text-sm font-bold text-text-primary leading-snug mb-1.5">
                                    {statusModalTask.title}
                                </p>
                                <div className="flex flex-wrap items-center gap-1.5">
                                    {sm && (
                                        <span
                                            className={`inline-flex items-center gap-1 text-[0.68rem] font-semibold px-2 py-0.5 rounded-full ${sm.cls}`}
                                        >
                                            {StatusIcon && <StatusIcon size={10} />}
                                            {statusModalTask.status}
                                        </span>
                                    )}
                                    {statusModalTask.projectName && (
                                        <span className="inline-flex items-center gap-1 text-[0.68rem] text-text-secondary px-2 py-0.5 rounded-full bg-border">
                                            <FolderOpen size={10} />
                                            {statusModalTask.projectName}
                                        </span>
                                    )}
                                </div>
                            </div>
                        );
                    })()}

                <label className="block text-xs font-semibold text-text-secondary mb-2">
                    New Status
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {Object.entries(STATUS_META).map(([status, { cls, Icon }]) => {
                        const selected = value === status;
                        return (
                            <button
                                key={status}
                                type="button"
                                onClick={() => setValue(status)}
                                className={`flex flex-col items-center justify-center gap-2 w-full px-3 py-4 rounded-xl border-2 text-sm font-semibold transition-all ${
                                    selected
                                        ? `${cls} border-current`
                                        : "border-border bg-surface text-text-secondary hover:border-border/80 hover:bg-border/30"
                                }`}
                            >
                                <Icon size={18} />
                                {status}
                            </button>
                        );
                    })}
                </div>
            </Modal.Body>
            <Modal.Footer>
                <button
                    onClick={() => setStatusModalTask(null)}
                    className="px-4 py-2 rounded-xl border border-border bg-surface text-text-secondary text-sm font-semibold hover:bg-border transition-colors"
                >
                    Cancel
                </button>
                <button
                    onClick={handleUpdate}
                    disabled={isPending || value === statusModalTask?.status}
                    className="flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-primary to-primary-dark text-white text-sm font-semibold shadow-[0_4px_12px_rgba(79,70,229,.3)] hover:-translate-y-px hover:shadow-[0_8px_18px_rgba(79,70,229,.4)] disabled:opacity-40 disabled:cursor-not-allowed disabled:translate-y-0 disabled:shadow-none transition-all"
                >
                    {isPending && (
                        <span className="w-3.5 h-3.5 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                    )}
                    {isPending ? "Updating…" : "Update"}
                </button>
            </Modal.Footer>
        </Modal>
    );
}
