import {
    GitBranch,
    FileText,
    CloudUpload,
    Palette,
    Link,
    Box,
    Image as ImageIcon,
    Video,
    FileSpreadsheet,
    Lightbulb,
    Zap,
    PauseCircle,
    CheckCircle2,
} from "lucide-react";

export const STATUS_STYLES = {
    planning: {
        label: "Planning",
        cls: "bg-blue-light text-blue border-blue/20",
        Icon: Lightbulb,
        iconCls: "text-blue",
    },
    active: {
        label: "Active",
        cls: "bg-teal-light text-teal border-teal/20",
        Icon: Zap,
        iconCls: "text-teal",
    },
    onHold: {
        label: "On Hold",
        cls: "bg-amber-light text-amber border-amber/20",
        Icon: PauseCircle,
        iconCls: "text-amber",
    },
    completed: {
        label: "Completed",
        cls: "bg-border text-text-secondary border-border",
        Icon: CheckCircle2,
        iconCls: "text-text-secondary",
    },
};

export const TYPE_ICONS = {
    repository:  GitBranch,
    document:    FileText,
    deployment:  CloudUpload,
    design:      Palette,
    reference:   Link,
    image:       ImageIcon,
    pdf:         FileText,
    video:       Video,
    excel:       FileSpreadsheet,
    link:        Link,
    other:       Box,
};
