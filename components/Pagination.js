"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";

export default function Pagination({ page, totalItems, pageSize, onPageChange }) {
    const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
    if (totalItems <= pageSize) return null;

    const safePage = Math.min(page, totalPages);
    const start = (safePage - 1) * pageSize + 1;
    const end = Math.min(safePage * pageSize, totalItems);

    const pages = [];
    if (totalPages <= 7) {
        for (let i = 1; i <= totalPages; i++) pages.push(i);
    } else if (safePage <= 4) {
        pages.push(1, 2, 3, 4, 5, "ellipsis-end", totalPages);
    } else if (safePage >= totalPages - 3) {
        pages.push(
            1,
            "ellipsis-start",
            totalPages - 4,
            totalPages - 3,
            totalPages - 2,
            totalPages - 1,
            totalPages
        );
    } else {
        pages.push(
            1,
            "ellipsis-start",
            safePage - 1,
            safePage,
            safePage + 1,
            "ellipsis-end",
            totalPages
        );
    }

    return (
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-text-muted">
                Showing {start}-{end} of {totalItems}
            </p>
            <nav className="flex items-center gap-1" aria-label="Pagination">
                <button
                    type="button"
                    onClick={() => onPageChange(safePage - 1)}
                    disabled={safePage === 1}
                    className="w-8 h-8 flex items-center justify-center rounded-lg border border-border bg-surface text-text-secondary hover:border-primary hover:text-primary disabled:opacity-40 disabled:pointer-events-none transition-colors"
                    aria-label="Previous page"
                >
                    <ChevronLeft size={15} />
                </button>

                {pages.map((item) =>
                    typeof item === "number" ? (
                        <button
                            type="button"
                            key={item}
                            onClick={() => onPageChange(item)}
                            className={`w-8 h-8 flex items-center justify-center rounded-lg text-xs font-semibold transition-colors ${
                                item === safePage
                                    ? "bg-primary text-white border border-primary"
                                    : "border border-border bg-surface text-text-secondary hover:border-primary hover:text-primary"
                            }`}
                            aria-current={item === safePage ? "page" : undefined}
                        >
                            {item}
                        </button>
                    ) : (
                        <span
                            key={item}
                            className="w-8 h-8 flex items-center justify-center text-xs text-text-muted"
                        >
                            ...
                        </span>
                    )
                )}

                <button
                    type="button"
                    onClick={() => onPageChange(safePage + 1)}
                    disabled={safePage === totalPages}
                    className="w-8 h-8 flex items-center justify-center rounded-lg border border-border bg-surface text-text-secondary hover:border-primary hover:text-primary disabled:opacity-40 disabled:pointer-events-none transition-colors"
                    aria-label="Next page"
                >
                    <ChevronRight size={15} />
                </button>
            </nav>
        </div>
    );
}
