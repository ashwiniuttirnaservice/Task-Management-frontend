"use client";

import { useEffect, useState, useMemo, useTransition, useRef } from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useUI } from "@/context/UIContext";
import { createProject, updateProject, revalidateProjects } from "@/actions/projectActions";
import { api } from "@/lib/api";
import { initials } from "@/lib/helpers";
import { projectSchema } from "@/lib/schemas";
import { splitResources, uploadResourceFiles } from "@/lib/resourceSubmit";
import ResourcesEditor from "@/components/ResourcesEditor";
import {
    Pencil,
    FolderPlus,
    X,
    CheckCircle,
    ChevronDown,
    Check,
    Search,
    Users,
    CalendarDays,
    Paperclip,
    Flag,
} from "lucide-react";

const STATUS_OPTIONS = [
    { value: "planning", label: "Planning", on: "peer-checked:bg-amber peer-checked:border-amber" },
    { value: "active", label: "Active", on: "peer-checked:bg-blue peer-checked:border-blue" },
    { value: "onHold", label: "On Hold", on: "peer-checked:bg-danger peer-checked:border-danger" },
    { value: "completed", label: "Completed", on: "peer-checked:bg-teal peer-checked:border-teal" },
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

const pillCls = (on) =>
    `flex-1 text-center cursor-pointer select-none rounded-xl border px-3 py-2 text-sm font-semibold transition-all ${on}`;

const labelCls = "block text-xs font-semibold text-text-secondary mb-1.5";

function Section({ Icon, title, a, b, children }) {
    return (
        <div className="sm:col-span-2 rounded-2xl border border-border p-4">
            <div className="flex items-center gap-2 mb-3">
                <span
                    className="w-7 h-7 rounded-lg flex items-center justify-center text-white"
                    style={{ background: `linear-gradient(135deg, ${a}, ${b})` }}
                >
                    <Icon size={14} />
                </span>
                <h3 className="text-sm font-semibold text-text-primary">{title}</h3>
            </div>
            {children}
        </div>
    );
}

function FieldError({ error }) {
    if (!error) return null;
    return <p className="text-xs text-danger mt-1">{error.message}</p>;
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
    const [uploadState, setUploadState] = useState(null); // { index, total, percent }
    const [isPending, startTransition] = useTransition();
    const [memberDrop, setMemberDrop] = useState(false);
    const [memberSearch, setMemberSearch] = useState("");
    const dropRef = useRef(null);

    const isEdit = !!editingProject;

    // keep the whole form object: ResourcesEditor needs it
    const form = useForm({
        resolver: zodResolver(projectSchema),
        defaultValues: DEFAULT_VALUES,
    });
    const {
        register,
        handleSubmit,
        reset,
        control,
        formState: { errors, isDirty },
    } = form;

    const eligibleMembers = useMemo(
        () =>
            teamListForModal.filter(
                (m) => m.isActive !== false && !m.workingEmail?.endsWith("@uttirna.in")
            ),
        [teamListForModal]
    );

    const filteredMembers = useMemo(
        () =>
            eligibleMembers.filter(
                (m) => !memberSearch || m.name.toLowerCase().includes(memberSearch.toLowerCase())
            ),
        [eligibleMembers, memberSearch]
    );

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
        setUploadState(null);
        setServerError(null);
        if (editingProject) {
            reset({
                name: editingProject.name ?? "",
                description: editingProject.description ?? "",
                status: editingProject.status ?? "planning",
                startDate: editingProject.startDate ? editingProject.startDate.slice(0, 10) : "",
                endDate: editingProject.endDate ? editingProject.endDate.slice(0, 10) : "",
                resources: (editingProject.resources ?? []).map((r) => ({
                    _id: r._id ?? "",
                    title: r.title ?? "",
                    type: r.type ?? "other",
                    category: r.category ?? "",
                    source: r.source ?? "link",
                    url: r.url ?? "",
                    description: r.description ?? "",
                    fileName: r.fileName ?? "",
                    mimeType: r.mimeType ?? "",
                    size: r.size ?? 0,
                    file: undefined,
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

        // new files are uploaded after the project is saved; everything else goes in the JSON
        const { newFiles, jsonResources } = splitResources(data.resources);
        const payload = {
            ...data,
            resources: jsonResources,
            startDate: data.startDate || undefined,
            endDate: data.endDate || undefined,
        };

        startTransition(async () => {
            // 1) save the project (links + already-uploaded files)
            const result = isEdit
                ? await updateProject(editingProject._id, payload)
                : await createProject(payload);

            if (result.error) {
                setServerError(result.error);
                return;
            }

            // 2) upload new files straight from the browser to the API
            const projectId = isEdit ? editingProject._id : result.data?.project?._id;

            if (newFiles.length && projectId) {
                try {
                    await uploadResourceFiles({
                        newFiles,
                        fieldName: "projectFiles",
                        upload: (fd, onPercent) =>
                            api.uploadProjectResource(projectId, fd, onPercent),
                        onProgress: setUploadState,
                    });
                } catch (err) {
                    // the project itself is already saved — close so a retry can't create a duplicate
                    await revalidateProjects();
                    setUploadState(null);
                    showToast?.(`Project saved, but file upload failed: ${err.message}`, "danger");
                    closeProjectModal();
                    return;
                }
                await revalidateProjects();
            }

            setUploadState(null);
            showToast?.(isEdit ? "Project updated." : "Project created.");
            closeProjectModal();
        });
    }

    function onInvalid() {
        setServerError("Please fix the highlighted fields before saving.");
    }

    const busy = isPending || !!uploadState;

    return (
        <>
            <div
                className="fixed inset-0 z-[1040] bg-black/50 backdrop-blur-[2px]"
                onClick={busy ? undefined : closeProjectModal}
            />

            {/* This layer sits above the backdrop, so it must handle outside clicks itself. */}
            <div
                className="fixed inset-0 z-[1050] flex items-center justify-center p-4"
                onMouseDown={(e) => {
                    if (e.target === e.currentTarget && !busy) closeProjectModal();
                }}
            >
                <div
                    className="bg-surface rounded-3xl shadow-lg w-full max-w-2xl border border-border max-h-[90vh] flex flex-col overflow-hidden"
                    onMouseDown={(e) => e.stopPropagation()}
                >
                    <form
                        onSubmit={handleSubmit(onSubmit, onInvalid)}
                        noValidate
                        autoComplete="off"
                        className="flex flex-col min-h-0"
                    >
                        {/* Header */}
                        <div
                            className="flex items-center justify-between px-6 py-4 shrink-0 text-white"
                            style={{ background: "linear-gradient(135deg, #4f46e5, #8b5cf6)" }}
                        >
                            <div className="flex items-center gap-3">
                                <span
                                    className="w-10 h-10 rounded-xl flex items-center justify-center"
                                    style={{ background: "rgba(255,255,255,.2)" }}
                                >
                                    {isEdit ? <Pencil size={18} /> : <FolderPlus size={18} />}
                                </span>
                                <div>
                                    <h2 className="font-semibold leading-tight">
                                        {isEdit ? "Edit Project" : "New Project"}
                                    </h2>
                                    <p className="text-xs text-white/75">
                                        {isEdit
                                            ? "Update the details below"
                                            : "Fill in the details and add your team"}
                                    </p>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={closeProjectModal}
                                disabled={busy}
                                className="w-8 h-8 rounded-lg flex items-center justify-center text-white/80 hover:text-white hover:bg-white/20 transition-colors disabled:opacity-50"
                            >
                                <X size={16} />
                            </button>
                        </div>

                        {/* Body */}
                        <div className="overflow-y-auto px-6 py-5 flex-1">
                            {serverError && (
                                <div className="mb-4 px-4 py-3 rounded-xl bg-danger-light border border-danger/20 text-danger text-sm">
                                    {serverError}
                                </div>
                            )}

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                {/* Project details */}
                                <Section
                                    Icon={FolderPlus}
                                    title="Project details"
                                    a="#0d9488"
                                    b="#34d399"
                                >
                                    <div className="grid grid-cols-1 gap-4">
                                        <div>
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

                                        <div>
                                            <label className={labelCls}>Description</label>
                                            <textarea
                                                className={inputCls(false)}
                                                rows={3}
                                                placeholder="Short project overview…"
                                                {...register("description")}
                                            />
                                        </div>

                                        <div>
                                            <label className={labelCls}>
                                                <Flag size={11} className="inline -mt-0.5 mr-1" />
                                                Status
                                            </label>
                                            <div className="flex gap-2">
                                                {STATUS_OPTIONS.map(({ value, label, on }) => (
                                                    <label key={value} className="flex-1">
                                                        <input
                                                            type="radio"
                                                            value={value}
                                                            className="sr-only peer"
                                                            {...register("status")}
                                                        />
                                                        <span
                                                            className={`block ${pillCls(`border-border text-text-secondary hover:bg-border/40 peer-checked:text-white !px-1 text-xs ${on}`)}`}
                                                        >
                                                            {label}
                                                        </span>
                                                    </label>
                                                ))}
                                            </div>
                                        </div>
                                    </div>
                                </Section>

                                {/* Team */}
                                <Section Icon={Users} title="Team" a="#4f46e5" b="#8b5cf6">
                                    <label className={labelCls}>Team Members</label>
                                    <Controller
                                        name="members"
                                        control={control}
                                        render={({ field: { value, onChange } }) => (
                                            <div className="space-y-2">
                                                <div className="relative" ref={dropRef}>
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            setMemberDrop((o) => !o);
                                                            setMemberSearch("");
                                                        }}
                                                        className="w-full flex items-center justify-between gap-2 rounded-xl border border-border bg-surface text-text-primary text-sm px-3 py-2.5 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all"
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
                                                                        setMemberSearch(
                                                                            e.target.value
                                                                        )
                                                                    }
                                                                    className="flex-1 text-sm bg-transparent outline-none text-text-primary placeholder:text-text-muted"
                                                                />
                                                            </div>
                                                            <ul className="max-h-48 overflow-y-auto py-1">
                                                                {filteredMembers.length === 0 && (
                                                                    <li className="px-3 py-3 text-xs text-text-muted text-center">
                                                                        {teamListForModal.length ===
                                                                        0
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
                                                                                onClick={() =>
                                                                                    onChange(
                                                                                        checked
                                                                                            ? value.filter(
                                                                                                  (
                                                                                                      id
                                                                                                  ) =>
                                                                                                      id !==
                                                                                                      m._id
                                                                                              )
                                                                                            : [
                                                                                                  ...value,
                                                                                                  m._id,
                                                                                              ]
                                                                                    )
                                                                                }
                                                                                className="w-full flex items-center gap-2.5 px-3 py-2 text-sm hover:bg-primary-light transition-colors text-left"
                                                                            >
                                                                                <span
                                                                                    className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-colors ${checked ? "bg-primary border-primary" : "border-border bg-surface"}`}
                                                                                >
                                                                                    {checked && (
                                                                                        <Check
                                                                                            size={
                                                                                                10
                                                                                            }
                                                                                            className="text-white"
                                                                                        />
                                                                                    )}
                                                                                </span>
                                                                                <span className="w-6 h-6 rounded-full bg-primary-light text-primary flex items-center justify-center text-[0.6rem] font-bold shrink-0">
                                                                                    {initials(
                                                                                        m.name
                                                                                    )}
                                                                                </span>
                                                                                <span className="text-text-primary flex-1 truncate">
                                                                                    {m.name}
                                                                                </span>
                                                                                {m.role ===
                                                                                    "admin" && (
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
                                                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-primary-light text-primary border border-primary/20"
                                                            >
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
                                                                    className="hover:text-danger transition-colors"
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
                                </Section>

                                {/* Schedule */}
                                <Section
                                    Icon={CalendarDays}
                                    title="Schedule"
                                    a="#d97706"
                                    b="#fbbf24"
                                >
                                    <div className="grid grid-cols-2 gap-4">
                                        <div>
                                            <label className={labelCls}>Start Date</label>
                                            <input
                                                type="date"
                                                className={inputCls(errors.startDate)}
                                                {...register("startDate")}
                                            />
                                            <FieldError error={errors.startDate} />
                                        </div>
                                        <div>
                                            <label className={labelCls}>End Date</label>
                                            <input
                                                type="date"
                                                className={inputCls(errors.endDate)}
                                                {...register("endDate")}
                                            />
                                            <FieldError error={errors.endDate} />
                                        </div>
                                    </div>
                                </Section>

                                {/* Resources */}
                                <Section Icon={Paperclip} title="Resources" a="#db2777" b="#fb7185">
                                    <ResourcesEditor
                                        form={form}
                                        title=""
                                        defaultType="repository"
                                        showCategory
                                        emptyHint="No resources yet — click Add to attach a link or upload an image, PDF, video or Excel file."
                                    />
                                </Section>
                            </div>
                        </div>

                        {/* Footer */}
                        <div className="flex items-center justify-end gap-2 px-6 py-4 border-t border-border shrink-0">
                            <button
                                type="button"
                                onClick={closeProjectModal}
                                disabled={busy}
                                className="px-4 py-2 rounded-xl border border-border bg-surface text-text-secondary text-sm font-semibold hover:bg-border transition-colors disabled:opacity-50"
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                disabled={busy || (isEdit && !isDirty)}
                                className="flex items-center gap-2 px-5 py-2 rounded-xl bg-gradient-to-r from-primary to-primary-dark text-white text-sm font-semibold shadow-[0_4px_12px_rgba(79,70,229,.3)] hover:-translate-y-px hover:shadow-[0_8px_18px_rgba(79,70,229,.4)] disabled:opacity-60 disabled:cursor-not-allowed transition-all min-w-[160px] justify-center"
                            >
                                {busy ? (
                                    <>
                                        <span className="w-3.5 h-3.5 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                                        {uploadState
                                            ? uploadState.percent >= 100
                                                ? `Processing ${uploadState.index}/${uploadState.total}…`
                                                : `Uploading ${uploadState.index}/${uploadState.total} · ${uploadState.percent}%`
                                            : "Saving…"}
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
