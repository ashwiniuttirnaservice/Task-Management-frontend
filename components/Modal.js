"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useModalAnimation } from "@/hooks/useModalAnimation";
import { X } from "lucide-react";

const sizeClasses = {
    sm: "max-w-sm",
    md: "max-w-md",
    lg: "max-w-lg",
    xl: "max-w-xl",
    "2xl": "max-w-2xl",
    "3xl": "max-w-3xl",
    "4xl": "max-w-4xl",
    "5xl": "max-w-5xl",
};

// placement "center" (default) = the usual centred dialog.
// placement "bottom" = a bottom sheet (full width, slides up, no floating close button: put a
// close control in the content). closeOnEscape is opt-in so existing modals behave as before.
function ModalRoot({
    isOpen,
    onClose,
    size = "2xl",
    children,
    showBackdrop = true,
    placement = "center",
    closeOnEscape = false,
}) {
    const { isVisible, backdropClass, contentClass } = useModalAnimation(isOpen);
    const [mounted, setMounted] = useState(false);
    useEffect(() => {
        setMounted(true);
    }, []);

    useEffect(() => {
        if (!isOpen || !closeOnEscape || !onClose) return;
        const onKey = (e) => {
            if (e.key === "Escape") onClose();
        };
        document.addEventListener("keydown", onKey);
        return () => document.removeEventListener("keydown", onKey);
    }, [isOpen, closeOnEscape, onClose]);

    const sheet = placement === "bottom";

    if (!isVisible || !mounted) return null;

    return createPortal(
        <>
            {showBackdrop && (
                <div
                    className={`fixed inset-0 z-[1040] bg-black/50 backdrop-blur-[2px] ${backdropClass}`}
                    onClick={onClose}
                />
            )}

            <div
                className={`fixed inset-0 z-[1050] flex justify-center ${sheet ? "items-end p-0" : "items-center p-4"}`}
                onMouseDown={(e) => {
                    if (e.target === e.currentTarget) onClose();
                }}
            >
                <div
                    className={`relative w-full ${sheet ? "" : sizeClasses[size]}`}
                    onMouseDown={(e) => e.stopPropagation()}
                >
                    {onClose && !sheet && (
                        <button
                            type="button"
                            onClick={onClose}
                            className="absolute -top-3 -right-3 z-10 w-8 h-8 rounded-full bg-black/40 backdrop-blur-sm border border-white/10 flex items-center justify-center text-white/70 hover:text-white hover:bg-black/60 transition-all shadow-lg"
                        >
                            <X size={15} />
                        </button>
                    )}
                    <div
                        className={
                            sheet
                                ? `bg-surface rounded-t-3xl shadow-lg w-full border border-border border-b-0 max-h-[85vh] flex flex-col overflow-hidden ${isOpen ? "modal-sheet-enter" : "modal-sheet-exit"}`
                                : `bg-surface rounded-3xl shadow-lg w-full border border-border max-h-[90vh] flex flex-col overflow-hidden ${contentClass}`
                        }
                    >
                        {children}
                    </div>
                </div>
            </div>
        </>,
        document.body
    );
}

function ModalHeader({
    title,
    subtitle,
    icon: Icon,
    onClose,
    headerColor = "linear-gradient(135deg, #4f46e5, #8b5cf6)",
    children,
}) {
    return (
        <div className="relative px-6 py-4 shrink-0 text-white" style={{ background: headerColor }}>
            <div className="flex items-center gap-3">
                {Icon && (
                    <span
                        className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                        style={{ background: "rgba(255,255,255,.2)" }}
                    >
                        <Icon size={18} />
                    </span>
                )}
                <div className="min-w-0">
                    <h2 className="font-semibold leading-tight">{title}</h2>
                    {subtitle && <p className="text-xs text-white/75">{subtitle}</p>}
                </div>
            </div>
            {children}
        </div>
    );
}

function ModalBody({ children, className = "" }) {
    return <div className={`overflow-y-auto px-6 py-5 flex-1 ${className}`}>{children}</div>;
}

function ModalFooter({ children, className = "" }) {
    return (
        <div
            className={`flex items-center justify-end gap-2 px-6 py-4 border-t border-border shrink-0 ${className}`}
        >
            {children}
        </div>
    );
}

export const Modal = Object.assign(ModalRoot, {
    Header: ModalHeader,
    Body: ModalBody,
    Footer: ModalFooter,
});

export default Modal;
