"use client";

import { X } from "lucide-react";
import Modal from "@/components/Modal";

// Bottom sheet that holds the module view (Tree / Path / Cards / Diagram) on screens below `lg`,
// so the tasks stay the main screen. Closes on Esc, backdrop click and the Close button.
export default function ModulesSheet({ isOpen, onClose, children }) {
    return (
        <Modal isOpen={isOpen} onClose={onClose} placement="bottom" closeOnEscape>
            <div role="dialog" aria-modal="true" aria-label="Modules" data-testid="modules-sheet" className="flex min-h-0 flex-col">
                <div className="flex items-center gap-2 px-4 py-3 border-b border-border shrink-0">
                    <h2 className="text-sm font-semibold text-text-primary">Modules</h2>
                    <button
                        type="button"
                        autoFocus
                        data-testid="modules-sheet-close"
                        aria-label="Close modules"
                        onClick={onClose}
                        className="ml-auto inline-flex items-center justify-center w-9 h-9 rounded-lg border border-border text-text-secondary hover:text-primary hover:border-primary"
                    >
                        <X size={16} />
                    </button>
                </div>
                <div className="overflow-auto px-4 py-3 flex-1 min-h-0">{children}</div>
            </div>
        </Modal>
    );
}
