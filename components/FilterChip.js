"use client";

import { X } from "lucide-react";

export default function FilterChip({ label, onRemove }) {
    return (
        <span className="group inline-flex items-center gap-1 px-2 py-px rounded-full text-[11px] font-medium border border-primary/20 bg-primary-light text-primary transition-all hover:bg-red-50 hover:text-red-600 hover:border-red-200">
            {label}
            <button
                type="button"
                onClick={onRemove}
                aria-label={`Remove ${label} filter`}
                className="opacity-50 group-hover:opacity-100 transition-opacity"
            >
                <X size={10} />
            </button>
        </span>
    );
}
