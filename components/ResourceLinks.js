"use client";

// Compact attachment list for task cards (and anywhere else).

import {
    Paperclip,
    GitBranch,
    FileText,
    CloudUpload,
    Palette,
    Link as LinkIcon,
    Box,
    Image as ImageIcon,
    Video,
    FileSpreadsheet,
} from "lucide-react";
import { formatSize } from "@/lib/resourceUtils";

const TYPE_ICONS = {
    repository: GitBranch,
    document: FileText,
    deployment: CloudUpload,
    design: Palette,
    reference: LinkIcon,
    image: ImageIcon,
    pdf: FileText,
    video: Video,
    excel: FileSpreadsheet,
    link: LinkIcon,
    other: Box,
};

export default function ResourceLinks({ resources = [], max = 3 }) {
    const list = (resources ?? []).filter((r) => r?.url);
    if (!list.length) return null;

    return (
        <div className="mb-3 space-y-1">
            <span className="flex items-center gap-1 text-[0.65rem] text-text-muted uppercase tracking-wider font-semibold">
                <Paperclip size={10} /> Attachments ({list.length})
            </span>
            {list.slice(0, max).map((r) => {
                const Icon = TYPE_ICONS[r.type] ?? LinkIcon;
                return (
                    <a
                        key={r._id}
                        href={r.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-1.5 text-xs text-primary hover:underline truncate"
                    >
                        <Icon size={12} className="shrink-0" />
                        <span className="truncate">{r.title || r.fileName || r.url}</span>
                        {r.source === "upload" && r.size > 0 && (
                            <span className="text-text-muted shrink-0">· {formatSize(r.size)}</span>
                        )}
                    </a>
                );
            })}
            {list.length > max && (
                <span className="text-xs text-text-muted">+{list.length - max} more</span>
            )}
        </div>
    );
}
