"use client";

import { useUI } from "@/context/UIContext";
import { CheckCircle2, XCircle, Info, X } from "lucide-react";

const TYPE_STYLES = {
    success: { bar: "bg-teal", Icon: CheckCircle2, iconCls: "text-teal" },
    danger: { bar: "bg-danger", Icon: XCircle, iconCls: "text-danger" },
    info: { bar: "bg-blue", Icon: Info, iconCls: "text-blue" },
};

export default function ToastStack() {
    const { toasts, dismissToast } = useUI();

    return (
        <div className="fixed bottom-5 right-5 z-[9999] flex flex-col gap-2 w-80">
            {toasts.map((t) => {
                const style = TYPE_STYLES[t.type] ?? TYPE_STYLES.success;
                const Icon = style.Icon;
                return (
                    <div
                        key={t.id}
                        className="relative bg-surface rounded-xl shadow-lg border border-border flex items-start gap-3 px-4 py-3 overflow-hidden"
                        role="alert"
                    >
                        <span
                            className={`absolute left-0 top-0 bottom-0 w-1 ${style.bar} rounded-l-xl`}
                        />
                        <Icon size={18} className={`${style.iconCls} mt-0.5 shrink-0`} />
                        <span className="text-sm text-text-primary flex-1 leading-snug">
                            {t.message}
                        </span>
                        <button
                            onClick={() => dismissToast(t.id)}
                            className="text-text-muted hover:text-text-primary transition-colors shrink-0"
                            aria-label="Dismiss"
                        >
                            <X size={18} />
                        </button>
                    </div>
                );
            })}
        </div>
    );
}
