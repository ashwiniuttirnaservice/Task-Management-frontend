"use client";

import { useState, useEffect, useTransition } from "react";
import { useUI } from "@/context/UIContext";
import { updateTaskStatus } from "@/actions/taskActions";
import { Modal } from "@/components/Modal";
import { RefreshCw } from "lucide-react";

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
        <Modal isOpen={!!statusModalTask} onClose={() => setStatusModalTask(null)} size="sm">
            <Modal.Header
                title="Update Status"
                icon={RefreshCw}
                onClose={() => setStatusModalTask(null)}
            />
            <Modal.Body>
                <label className="block text-xs font-semibold text-text-secondary mb-1.5">
                    New Status
                </label>
                <select
                    value={value}
                    onChange={(e) => setValue(e.target.value)}
                    className="w-full rounded-xl border border-border bg-surface text-text-primary text-sm px-3 py-2.5 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all"
                >
                    <option value="Pending">Pending</option>
                    <option value="In Progress">In Progress</option>
                    <option value="Completed">Completed</option>
                </select>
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
                    disabled={isPending}
                    className="flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-primary to-primary-dark text-white text-sm font-semibold shadow-[0_4px_12px_rgba(79,70,229,.3)] hover:-translate-y-px hover:shadow-[0_8px_18px_rgba(79,70,229,.4)] disabled:opacity-60 disabled:cursor-not-allowed transition-all"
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
