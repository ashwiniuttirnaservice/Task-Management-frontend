"use client";

import { X } from "lucide-react";

export default function FilterChip({ label, onRemove }) {
    return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-primary-light text-primary border border-primary/20">
            {label}
            <button
                type="button"
                onClick={onRemove}
                className="hover:text-danger transition-colors"
            >
                <X size={11} />
            </button>
        </span>
    );
}
