"use client";

import { useEffect, useState, useTransition, useRef } from "react";
import { useForm, useFieldArray, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useUI } from "@/context/UIContext";
import { createProject, updateProject } from "@/actions/projectActions";
import { projectSchema } from "@/lib/schemas";
import {
    Pencil,
    FolderPlus,
    X,
    Plus,
    CheckCircle,
    ChevronDown,
    Check,
    Search,
    GitBranch,
    FileText,
    CloudUpload,
    Palette,
    Link,
    Box,
} from "lucide-react";

const RESOURCE_TYPES = [
    { value: "repository", label: "Repository" },
    { value: "document", label: "Document" },
    { value: "deployment", label: "Deployment" },
    { value: "design", label: "Design" },
    { value: "reference", label: "Reference" },
    { value: "other", label: "Other" },
];

const CATEGORY_SUGGESTIONS = [
    "frontend",
    "backend",
    "fullStack",
    "adminPanel",
    "examPanel",
    "studentPanel",
    "clientPanel",
    "dashboard",
    "database",
    "api",
    "uiUx",
    "documentation",
    "general",
    "other",
];

const STATUS_OPTIONS = [
    { value: "planning", label: "Planning" },
    { value: "active", label: "Active" },
    { value: "onHold", label: "On Hold" },
    { value: "completed", label: "Completed" },
];

const DEFAULT_VALUES = {
    name: "",
    description: "",
    status: "planning",
    startDate: "",
    endDate: "",
    resources: [],
    members: [],
};

const inputCls = (err) =>
    `w-full rounded-xl border ${err ? "border-danger" : "border-border"} bg-surface text-text-primary text-sm px-3 py-2.5 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all placeholder:text-text-muted`;

const labelCls = "block text-xs font-semibold text-text-secondary mb-1.5";

function FieldError({ error }) {
    if (!error) return null;
    return <p className="text-xs text-danger mt-1">{error.message}</p>;
}

function initials(name = "") {
    return name
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((w) => w[0]?.toUpperCase() ?? "")
        .join("");
}

export default function ProjectModal() {
    const {
        projectModalOpen,
        editingProject,
        closeProjectModal,
        showToast,
        teamListForModal = [],
    } = useUI();

    const [serverError, setServerError] = useState(null);
    const [isPending, startTransition] = useTransition();
    const [memberDrop, setMemberDrop] = useState(false);
    const [memberSearch, setMemberSearch] = useState("");
    const dropRef = useRef(null);

    const isEdit = !!editingProject;

    const {
        register,
        handleSubmit,
        reset,
        control,
        watch,
        formState: { errors, isDirty },
    } = useForm({
        resolver: zodResolver(projectSchema),
        defaultValues: DEFAULT_VALUES,
    });

    const { fields, append, remove } = useFieldArray({ control, name: "resources" });
    const selectedMemberIds = watch("members");

    // close dropdown on outside click
    useEffect(() => {
        if (!memberDrop) return;
        function handler(e) {
            if (dropRef.current && !dropRef.current.contains(e.target)) setMemberDrop(false);
        }
        document.addEventListener("mousedown", handler);
        return () => document.removeEventListener("mousedown", handler);
    }, [memberDrop]);

    useEffect(() => {
        if (!projectModalOpen) return;
        setMemberDrop(false);
        setMemberSearch("");
        if (editingProject) {
            reset({
                name: editingProject.name ?? "",
                description: editingProject.description ?? "",
                status: editingProject.status ?? "planning",
                startDate: editingProject.startDate ? editingProject.startDate.slice(0, 10) : "",
                endDate: editingProject.endDate ? editingProject.endDate.slice(0, 10) : "",
                resources: (editingProject.resources ?? []).map((r) => ({
                    title: r.title ?? "",
                    type: r.type ?? "other",
                    category: r.category ?? "",
                    url: r.url ?? "",
                    description: r.description ?? "",
                })),
                members: (editingProject.members ?? []).map((m) =>
                    typeof m === "string" ? m : m._id?.toString()
                ),
            });
        } else {
            reset(DEFAULT_VALUES);
        }
    }, [projectModalOpen, editingProject, reset]);

    if (!projectModalOpen) return null;

    function onSubmit(data) {
        setServerError(null);
        const payload = {
            ...data,
            startDate: data.startDate || undefined,
            endDate: data.endDate || undefined,
        };
        startTransition(async () => {
            const result = isEdit
                ? await updateProject(editingProject._id, payload)
                : await createProject(payload);
            if (result.error) setServerError(result.error);
            else {
                showToast?.(isEdit ? "Project updated." : "Project created.");
                closeProjectModal();
            }
        });
    }

    const eligibleMembers = teamListForModal.filter(
        (m) => m.isActive !== false && !m.workingEmail?.endsWith("@uttirna.in")
    );

    const filteredMembers = eligibleMembers.filter(
        (m) => !memberSearch || m.name.toLowerCase().includes(memberSearch.toLowerCase())
    );

    return (
        <>
            <div className="fixed inset-0 bg-black/50 z-[1040]" onClick={closeProjectModal} />

            <div className="fixed inset-0 z-[1050] flex items-center justify-center p-4">
                <div className="bg-surface rounded-2xl shadow-lg w-full max-w-2xl border border-border max-h-[90vh] flex flex-col">
                    <form
                        onSubmit={handleSubmit(onSubmit)}
                        noValidate
                        autoComplete="off"
                        className="flex flex-col min-h-0"
                    >
                        {/* Header */}
                        <div className="flex items-center justify-between px-6 py-4 border-b border-border shrink-0">
                            <h2 className="font-semibold text-text-primary flex items-center gap-2">
                                {isEdit ? (
                                    <Pencil size={15} className="text-primary" />
                                ) : (
                                    <FolderPlus size={15} className="text-primary" />
                                )}
                                {isEdit ? "Edit Project" : "New Project"}
                            </h2>
                            <button
                                type="button"
                                onClick={closeProjectModal}
                                disabled={isPending}
                                className="w-7 h-7 rounded-lg flex items-center justify-center text-text-muted hover:text-text-primary hover:bg-border transition-colors"
                            >
                                <X size={14} />
                            </button>
                        </div>

                        {/* Body */}
                        <div className="overflow-y-auto px-6 py-5 flex-1">
                            {serverError && (
                                <div className="mb-4 px-4 py-3 rounded-xl bg-danger-light border border-danger/20 text-danger text-sm">
                                    {serverError}
                                </div>
                            )}

                            {/* Name */}
                            <div className="mb-4">
                                <label className={labelCls}>
                                    Project Name <span className="text-danger">*</span>
                                </label>
                                <input
                                    className={inputCls(errors.name)}
                                    placeholder="Uttirna LMS"
                                    {...register("name")}
                                />
                                <FieldError error={errors.name} />
                            </div>

                            {/* Description */}
                            <div className="mb-4">
                                <label className={labelCls}>Description</label>
                                <textarea
                                    className={inputCls(false)}
                                    rows={2}
                                    placeholder="Short project overview…"
                                    {...register("description")}
                                />
                            </div>

                            {/* Status + Dates */}
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-5">
                                <div>
                                    <label className={labelCls}>Status</label>
                                    <select className={inputCls(false)} {...register("status")}>
                                        {STATUS_OPTIONS.map((o) => (
                                            <option key={o.value} value={o.value}>
                                                {o.label}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <label className={labelCls}>Start Date</label>
                                    <input
                                        type="date"
                                        className={inputCls(false)}
                                        {...register("startDate")}
                                    />
                                </div>
                                <div>
                                    <label className={labelCls}>End Date</label>
                                    <input
                                        type="date"
                                        className={inputCls(false)}
                                        {...register("endDate")}
                                    />
                                </div>
                            </div>

                            {/* Members multi-select */}
                            <div className="mb-5">
                                <label className={labelCls}>Team Members</label>
                                <Controller
                                    name="members"
                                    control={control}
                                    render={({ field: { value, onChange } }) => (
                                        <div className="space-y-2">
                                            <div className="relative" ref={dropRef}>
                                                {/* Trigger */}
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setMemberDrop((o) => !o);
                                                        setMemberSearch("");
                                                    }}
                                                    className="w-full flex items-center justify-between gap-2 rounded-xl border border-border bg-surface text-sm px-3 py-2.5 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all"
                                                >
                                                    <span className="text-text-muted">
                                                        {value.length === 0
                                                            ? "Assign team members…"
                                                            : `${value.length} member${value.length !== 1 ? "s" : ""} assigned`}
                                                    </span>
                                                    <ChevronDown
                                                        size={14}
                                                        className={`text-text-muted transition-transform ${memberDrop ? "rotate-180" : ""}`}
                                                    />
                                                </button>

                                                {/* Dropdown */}
                                                {memberDrop && (
                                                    <div className="absolute z-50 mt-1 w-full bg-surface border border-border rounded-xl shadow-lg overflow-hidden">
                                                        <div className="flex items-center gap-2 px-3 py-2 border-b border-border">
                                                            <Search
                                                                size={13}
                                                                className="text-text-muted shrink-0"
                                                            />
                                                            <input
                                                                autoFocus
                                                                type="text"
                                                                placeholder="Search members…"
                                                                value={memberSearch}
                                                                onChange={(e) =>
                                                                    setMemberSearch(e.target.value)
                                                                }
                                                                className="flex-1 text-sm bg-transparent outline-none text-text-primary placeholder:text-text-muted"
                                                            />
                                                        </div>
                                                        <ul className="max-h-48 overflow-y-auto py-1">
                                                            {filteredMembers.length === 0 && (
                                                                <li className="px-3 py-3 text-xs text-text-muted text-center">
                                                                    {teamListForModal.length === 0
                                                                        ? "No members added yet."
                                                                        : "No matches."}
                                                                </li>
                                                            )}
                                                            {filteredMembers.map((m) => {
                                                                const checked = value.includes(
                                                                    m._id
                                                                );
                                                                return (
                                                                    <li key={m._id}>
                                                                        <button
                                                                            type="button"
                                                                            onClick={() => {
                                                                                const next = checked
                                                                                    ? value.filter(
                                                                                          (id) =>
                                                                                              id !==
                                                                                              m._id
                                                                                      )
                                                                                    : [
                                                                                          ...value,
                                                                                          m._id,
                                                                                      ];
                                                                                onChange(next);
                                                                            }}
                                                                            className="w-full flex items-center gap-2.5 px-3 py-2 text-sm hover:bg-primary-light transition-colors text-left"
                                                                        >
                                                                            <span
                                                                                className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-colors ${checked ? "bg-primary border-primary" : "border-border bg-surface"}`}
                                                                            >
                                                                                {checked && (
                                                                                    <Check
                                                                                        size={10}
                                                                                        className="text-white"
                                                                                    />
                                                                                )}
                                                                            </span>
                                                                            <span className="w-7 h-7 rounded-full flex items-center justify-center text-[0.6rem] font-bold text-white bg-gradient-to-br from-primary to-violet-500 shrink-0">
                                                                                {initials(m.name)}
                                                                            </span>
                                                                            <span className="text-text-primary flex-1 truncate">
                                                                                {m.name}
                                                                            </span>
                                                                            {m.role === "admin" && (
                                                                                <span className="text-[0.6rem] font-semibold px-1.5 py-0.5 rounded-full bg-amber-light text-amber">
                                                                                    Admin
                                                                                </span>
                                                                            )}
                                                                        </button>
                                                                    </li>
                                                                );
                                                            })}
                                                        </ul>
                                                    </div>
                                                )}
                                            </div>

                                            {/* Selected tags */}
                                            <div className="flex flex-wrap gap-1.5 min-h-[2rem]">
                                                {value.map((id) => {
                                                    const m = teamListForModal.find(
                                                        (t) => t._id === id
                                                    );
                                                    if (!m) return null;
                                                    return (
                                                        <span
                                                            key={id}
                                                            className="inline-flex items-center gap-1.5 pl-1 pr-2.5 py-1 rounded-full text-xs font-medium bg-primary-light text-primary border border-primary/20"
                                                        >
                                                            <span className="w-5 h-5 rounded-full flex items-center justify-center text-[0.55rem] font-bold text-white bg-gradient-to-br from-primary to-violet-500">
                                                                {initials(m.name)}
                                                            </span>
                                                            {m.name}
                                                            <button
                                                                type="button"
                                                                onClick={() =>
                                                                    onChange(
                                                                        value.filter(
                                                                            (x) => x !== id
                                                                        )
                                                                    )
                                                                }
                                                                className="hover:text-danger transition-colors ml-0.5"
                                                            >
                                                                <X size={12} />
                                                            </button>
                                                        </span>
                                                    );
                                                })}
                                                {value.length === 0 && (
                                                    <span className="text-xs text-text-muted self-center">
                                                        No members assigned.
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                    )}
                                />
                            </div>

                            {/* Resources */}
                            <div>
                                <div className="flex items-center justify-between mb-3">
                                    <span className="text-xs font-semibold text-text-secondary uppercase tracking-wider">
                                        Resources
                                    </span>
                                    <button
                                        type="button"
                                        onClick={() =>
                                            append({
                                                title: "",
                                                type: "repository",
                                                category: "",
                                                url: "",
                                                description: "",
                                            })
                                        }
                                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border bg-surface text-text-secondary text-xs font-semibold hover:bg-primary-light hover:text-primary hover:border-primary transition-colors"
                                    >
                                        <Plus size={13} /> Add Resource
                                    </button>
                                </div>

                                {fields.length === 0 && (
                                    <p className="text-xs text-text-muted py-3 text-center border border-dashed border-border rounded-xl">
                                        No resources yet — click <strong>Add Resource</strong> to
                                        link a repo, doc, or deployment.
                                    </p>
                                )}

                                <div className="space-y-3">
                                    {fields.map((field, i) => (
                                        <div
                                            key={field.id}
                                            className="relative p-4 rounded-xl border border-border bg-surface"
                                        >
                                            <button
                                                type="button"
                                                onClick={() => remove(i)}
                                                className="absolute top-3 right-3 w-6 h-6 rounded-lg flex items-center justify-center text-text-muted hover:bg-danger-light hover:text-danger transition-colors"
                                                title="Remove resource"
                                            >
                                                <X size={12} />
                                            </button>

                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pr-8">
                                                <div>
                                                    <label className={labelCls}>Title</label>
                                                    <input
                                                        className={inputCls(
                                                            errors.resources?.[i]?.title
                                                        )}
                                                        placeholder="Frontend Repo"
                                                        {...register(`resources.${i}.title`)}
                                                    />
                                                    <FieldError
                                                        error={errors.resources?.[i]?.title}
                                                    />
                                                </div>
                                                <div className="grid grid-cols-2 gap-2">
                                                    <div>
                                                        <label className={labelCls}>Type</label>
                                                        <select
                                                            className={inputCls(false)}
                                                            {...register(`resources.${i}.type`)}
                                                        >
                                                            {RESOURCE_TYPES.map((t) => (
                                                                <option
                                                                    key={t.value}
                                                                    value={t.value}
                                                                >
                                                                    {t.label}
                                                                </option>
                                                            ))}
                                                        </select>
                                                    </div>
                                                    <div>
                                                        <label className={labelCls}>Category</label>
                                                        <select
                                                            className={inputCls(false)}
                                                            {...register(`resources.${i}.category`)}
                                                        >
                                                            <option value="">— none —</option>
                                                            {CATEGORY_SUGGESTIONS.map((c) => (
                                                                <option key={c} value={c}>
                                                                    {c}
                                                                </option>
                                                            ))}
                                                        </select>
                                                    </div>
                                                </div>
                                                <div className="sm:col-span-2">
                                                    <label className={labelCls}>URL</label>
                                                    <input
                                                        type="url"
                                                        className={inputCls(
                                                            errors.resources?.[i]?.url
                                                        )}
                                                        placeholder="https://github.com/…"
                                                        {...register(`resources.${i}.url`)}
                                                    />
                                                    <FieldError
                                                        error={errors.resources?.[i]?.url}
                                                    />
                                                </div>
                                                <div className="sm:col-span-2">
                                                    <label className={labelCls}>Description</label>
                                                    <input
                                                        className={inputCls(false)}
                                                        placeholder="Optional notes…"
                                                        {...register(`resources.${i}.description`)}
                                                    />
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>

                        {/* Footer */}
                        <div className="flex items-center justify-end gap-2 px-6 py-4 border-t border-border shrink-0">
                            <button
                                type="button"
                                onClick={closeProjectModal}
                                disabled={isPending}
                                className="px-4 py-2 rounded-xl border border-border bg-surface text-text-secondary text-sm font-semibold hover:bg-border transition-colors"
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                disabled={isPending || (isEdit && !isDirty)}
                                className="flex items-center gap-2 px-5 py-2 rounded-xl bg-gradient-to-r from-primary to-primary-dark text-white text-sm font-semibold shadow-[0_4px_12px_rgba(79,70,229,.3)] hover:-translate-y-px hover:shadow-[0_8px_18px_rgba(79,70,229,.4)] disabled:opacity-60 disabled:cursor-not-allowed transition-all min-w-[140px] justify-center"
                            >
                                {isPending ? (
                                    <>
                                        <span className="w-3.5 h-3.5 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                                        Saving…
                                    </>
                                ) : (
                                    <>
                                        {isEdit ? (
                                            <CheckCircle size={15} />
                                        ) : (
                                            <FolderPlus size={15} />
                                        )}
                                        {isEdit ? "Save Changes" : "Create Project"}
                                    </>
                                )}
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        </>
    );
}
