"use client";

import { useEffect, useState, useMemo, useTransition, useRef } from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useUI } from "@/context/UIContext";
import { createTask, updateTask, revalidateTasks } from "@/actions/taskActions";
import { api } from "@/lib/api";
import { todayISO, initials } from "@/lib/helpers";
import { taskSchema } from "@/lib/schemas";
import { splitResources, uploadResourceFiles } from "@/lib/resourceSubmit";
import ResourcesEditor from "@/components/ResourcesEditor";
import {
    Pencil,
    ClipboardPlus,
    X,
    CheckCircle,
    ChevronDown,
    Check,
    Search,
    RefreshCw,
    Users,
    FolderOpen,
    CalendarDays,
    Paperclip,
    Flag,
} from "lucide-react";

const DEFAULTS = {
    assignedMembers: [],
    projectName: "",
    title: "",
    description: "",
    priority: "Medium",
    status: "Pending",
    startDate: todayISO(),
    deadline: "",
    startTime: "",
    endTime: "",
    resources: [],
};

const inputCls = (err) =>
    `w-full rounded-xl border ${err ? "border-danger" : "border-border"} bg-surface text-text-primary text-sm px-3 py-2.5 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all placeholder:text-text-muted`;

const pillCls = (on) =>
    `flex-1 text-center cursor-pointer select-none rounded-xl border px-3 py-2 text-sm font-semibold transition-all ${on}`;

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

const labelCls = "block text-xs font-semibold text-text-secondary mb-1.5";

function FieldError({ error }) {
    if (!error) return null;
    return <p className="text-xs text-danger mt-1">{error.message}</p>;
}

export default function TaskModal() {
    const {
        taskModalOpen,
        editingTask,
        closeTaskModal,
        showToast,
        teamListForModal = [],
        projectListForModal = [],
        refetchTeamForModal,
        refetchProjectsForModal,
        refetchingTeam,
        refetchingProjects,
    } = useUI();

    const [serverError, setServerError] = useState(null);
    const [uploadState, setUploadState] = useState(null); // { index, total, percent }
    const [isPending, startTransition] = useTransition();
    const [memberDropOpen, setMemberDropOpen] = useState(false);
    const [projectDropOpen, setProjectDropOpen] = useState(false);
    const [memberSearch, setMemberSearch] = useState("");
    const [projectSearch, setProjectSearch] = useState("");
    const memberRef = useRef(null);
    const projectRef = useRef(null);

    // keep the whole form object: ResourcesEditor needs it
    const form = useForm({
        resolver: zodResolver(taskSchema),
        defaultValues: DEFAULTS,
    });
    const {
        register,
        handleSubmit,
        control,
        reset,
        formState: { errors, isDirty },
    } = form;

    // Exclude admin from member dropdown
    const eligibleMembers = useMemo(
        () => teamListForModal.filter((m) => m.role !== "admin" && m.isActive !== false),
        [teamListForModal]
    );

    const filteredMembers = useMemo(
        () =>
            eligibleMembers.filter(
                (m) => !memberSearch || m.name.toLowerCase().includes(memberSearch.toLowerCase())
            ),
        [eligibleMembers, memberSearch]
    );

    const filteredProjects = useMemo(
        () =>
            projectListForModal.filter(
                (p) => !projectSearch || p.name.toLowerCase().includes(projectSearch.toLowerCase())
            ),
        [projectListForModal, projectSearch]
    );

    // Close dropdowns on outside click
    useEffect(() => {
        function handler(e) {
            if (memberRef.current && !memberRef.current.contains(e.target))
                setMemberDropOpen(false);
            if (projectRef.current && !projectRef.current.contains(e.target))
                setProjectDropOpen(false);
        }
        document.addEventListener("mousedown", handler);
        return () => document.removeEventListener("mousedown", handler);
    }, []);

    useEffect(() => {
        if (!taskModalOpen) return;
        setMemberDropOpen(false);
        setProjectDropOpen(false);
        setMemberSearch("");
        setProjectSearch("");
        setUploadState(null);
        if (editingTask) {
            // assignedMembers may be populated objects or bare id strings
            const members = (editingTask.assignedMembers || []).map((m) =>
                typeof m === "object" ? (m._id?.toString() ?? m._id) : m
            );
            reset({
                assignedMembers: members,
                projectName: editingTask.projectName || "",
                title: editingTask.title,
                description: editingTask.description,
                priority: editingTask.priority,
                status: editingTask.status,
                startDate: editingTask.startDate,
                deadline: editingTask.deadline,
                startTime: editingTask.startTime || "",
                endTime: editingTask.endTime || "",
                resources: (editingTask.resources ?? []).map((r) => ({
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
            });
        } else {
            reset({ ...DEFAULTS, startDate: todayISO() });
        }
    }, [taskModalOpen, editingTask, reset]);

    if (!taskModalOpen) return null;

    function onSubmit(data) {
        setServerError(null);

        // new files are uploaded after the task is saved; everything else goes in the JSON
        const { newFiles, jsonResources } = splitResources(data.resources);
        const payload = { ...data, resources: jsonResources };

        startTransition(async () => {
            // 1) save the task (links + already-uploaded files)
            const result = editingTask
                ? await updateTask(editingTask._id, payload)
                : await createTask(payload);

            if (result.error) {
                setServerError(result.error);
                return;
            }

            // 2) upload new files straight from the browser to the API
            const taskId = editingTask ? editingTask._id : result.data?.task?._id;

            if (newFiles.length && taskId) {
                try {
                    await uploadResourceFiles({
                        newFiles,
                        fieldName: "taskFiles",
                        upload: (fd, onPercent) => api.uploadTaskResource(taskId, fd, onPercent),
                        onProgress: setUploadState,
                    });
                } catch (err) {
                    // the task itself is already saved — close so a retry can't create a duplicate
                    await revalidateTasks();
                    setUploadState(null);
                    showToast?.(`Task saved, but file upload failed: ${err.message}`, "danger");
                    closeTaskModal();
                    return;
                }
                await revalidateTasks();
            }

            setUploadState(null);
            showToast?.(editingTask ? "Task updated." : "Task created.");
            closeTaskModal();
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
                onClick={busy ? undefined : closeTaskModal}
            />

            {/* This layer sits above the backdrop, so it must handle outside clicks itself. */}
            <div
                className="fixed inset-0 z-[1050] flex items-center justify-center p-4"
                onMouseDown={(e) => {
                    if (e.target === e.currentTarget && !busy) closeTaskModal();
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
                                    {editingTask ? (
                                        <Pencil size={18} />
                                    ) : (
                                        <ClipboardPlus size={18} />
                                    )}
                                </span>
                                <div>
                                    <h2 className="font-semibold leading-tight">
                                        {editingTask ? "Edit Task" : "Add New Task"}
                                    </h2>
                                    <p className="text-xs text-white/75">
                                        {editingTask
                                            ? "Update the details below"
                                            : "Fill in the details and assign it to your team"}
                                    </p>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={closeTaskModal}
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
                                <Section Icon={Users} title="Assignment" a="#4f46e5" b="#8b5cf6">
                                    <div className="space-y-4">
                                        {/* Assigned Members multi-select */}
                                        <div className="sm:col-span-2">
                                            <div className="flex items-center gap-1.5 mb-1.5">
                                                <label className="block text-xs font-semibold text-text-secondary">
                                                    Assigned Members{" "}
                                                    <span className="text-danger">*</span>
                                                </label>
                                                <button
                                                    type="button"
                                                    onClick={refetchTeamForModal}
                                                    disabled={refetchingTeam}
                                                    title="Refetch members"
                                                    className="w-5 h-5 rounded flex items-center justify-center text-text-muted hover:text-primary transition-colors"
                                                >
                                                    <RefreshCw
                                                        size={11}
                                                        className={
                                                            refetchingTeam ? "animate-spin" : ""
                                                        }
                                                    />
                                                </button>
                                            </div>
                                            <Controller
                                                name="assignedMembers"
                                                control={control}
                                                render={({ field: { value, onChange } }) => (
                                                    <div className="space-y-2">
                                                        <div className="relative" ref={memberRef}>
                                                            <button
                                                                type="button"
                                                                onClick={() => {
                                                                    setMemberDropOpen((o) => !o);
                                                                    setMemberSearch("");
                                                                }}
                                                                className="w-full flex items-center justify-between gap-2 rounded-xl border border-border bg-surface text-text-primary text-sm px-3 py-2.5 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all"
                                                            >
                                                                <span className="text-text-muted">
                                                                    {value.length === 0
                                                                        ? "Select members…"
                                                                        : `${value.length} member${value.length !== 1 ? "s" : ""} selected`}
                                                                </span>
                                                                <ChevronDown
                                                                    size={14}
                                                                    className={`text-text-muted transition-transform ${memberDropOpen ? "rotate-180" : ""}`}
                                                                />
                                                            </button>

                                                            {memberDropOpen && (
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
                                                                        {filteredMembers.length ===
                                                                            0 && (
                                                                            <li className="px-3 py-3 text-xs text-text-muted text-center">
                                                                                {eligibleMembers.length ===
                                                                                0
                                                                                    ? "No active members found."
                                                                                    : "No matches."}
                                                                            </li>
                                                                        )}
                                                                        {filteredMembers.map(
                                                                            (m) => {
                                                                                const id =
                                                                                    m._id?.toString() ??
                                                                                    m._id;
                                                                                const checked =
                                                                                    value.includes(
                                                                                        id
                                                                                    );
                                                                                return (
                                                                                    <li key={id}>
                                                                                        <button
                                                                                            type="button"
                                                                                            onClick={() => {
                                                                                                const next =
                                                                                                    checked
                                                                                                        ? value.filter(
                                                                                                              (
                                                                                                                  v
                                                                                                              ) =>
                                                                                                                  v !==
                                                                                                                  id
                                                                                                          )
                                                                                                        : [
                                                                                                              ...value,
                                                                                                              id,
                                                                                                          ];
                                                                                                onChange(
                                                                                                    next
                                                                                                );
                                                                                            }}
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
                                                                                            <span className="text-text-primary flex-1">
                                                                                                {
                                                                                                    m.name
                                                                                                }
                                                                                            </span>
                                                                                            <span className="text-[0.65rem] text-text-muted capitalize">
                                                                                                {
                                                                                                    m.position
                                                                                                }
                                                                                            </span>
                                                                                        </button>
                                                                                    </li>
                                                                                );
                                                                            }
                                                                        )}
                                                                    </ul>
                                                                </div>
                                                            )}
                                                        </div>

                                                        {/* Selected tags */}
                                                        <div className="flex flex-wrap gap-1.5 min-h-[2rem]">
                                                            {value.map((id) => {
                                                                const member =
                                                                    teamListForModal.find(
                                                                        (m) =>
                                                                            (m._id?.toString() ??
                                                                                m._id) === id
                                                                    );
                                                                return (
                                                                    <span
                                                                        key={id}
                                                                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-primary-light text-primary border border-primary/20"
                                                                    >
                                                                        {member?.name ?? id}
                                                                        <button
                                                                            type="button"
                                                                            onClick={() =>
                                                                                onChange(
                                                                                    value.filter(
                                                                                        (v) =>
                                                                                            v !== id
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
                                            <FieldError error={errors.assignedMembers} />
                                        </div>

                                        {/* Project */}
                                        <div className="sm:col-span-2">
                                            <div className="flex items-center gap-1.5 mb-1.5">
                                                <label className="block text-xs font-semibold text-text-secondary">
                                                    Project
                                                </label>
                                                <button
                                                    type="button"
                                                    onClick={refetchProjectsForModal}
                                                    disabled={refetchingProjects}
                                                    title="Refetch projects"
                                                    className="w-5 h-5 rounded flex items-center justify-center text-text-muted hover:text-primary transition-colors"
                                                >
                                                    <RefreshCw
                                                        size={11}
                                                        className={
                                                            refetchingProjects ? "animate-spin" : ""
                                                        }
                                                    />
                                                </button>
                                            </div>
                                            <Controller
                                                name="projectName"
                                                control={control}
                                                render={({ field: { value, onChange } }) => (
                                                    <div className="relative" ref={projectRef}>
                                                        <button
                                                            type="button"
                                                            onClick={() => {
                                                                setProjectDropOpen((o) => !o);
                                                                setProjectSearch("");
                                                            }}
                                                            className="w-full flex items-center justify-between gap-2 rounded-xl border border-border bg-surface text-text-primary text-sm px-3 py-2.5 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all"
                                                        >
                                                            <span
                                                                className={
                                                                    value
                                                                        ? "text-text-primary"
                                                                        : "text-text-muted"
                                                                }
                                                            >
                                                                {value ||
                                                                    "Select project (optional)"}
                                                            </span>
                                                            <ChevronDown
                                                                size={14}
                                                                className={`text-text-muted transition-transform shrink-0 ${projectDropOpen ? "rotate-180" : ""}`}
                                                            />
                                                        </button>

                                                        {projectDropOpen && (
                                                            <div className="absolute z-50 mt-1 w-full bg-surface border border-border rounded-xl shadow-lg overflow-hidden">
                                                                <div className="flex items-center gap-2 px-3 py-2 border-b border-border">
                                                                    <Search
                                                                        size={13}
                                                                        className="text-text-muted shrink-0"
                                                                    />
                                                                    <input
                                                                        autoFocus
                                                                        type="text"
                                                                        placeholder="Search projects…"
                                                                        value={projectSearch}
                                                                        onChange={(e) =>
                                                                            setProjectSearch(
                                                                                e.target.value
                                                                            )
                                                                        }
                                                                        className="flex-1 text-sm bg-transparent outline-none text-text-primary placeholder:text-text-muted"
                                                                    />
                                                                </div>
                                                                <ul className="max-h-48 overflow-y-auto py-1">
                                                                    <li>
                                                                        <button
                                                                            type="button"
                                                                            onClick={() => {
                                                                                onChange("");
                                                                                setProjectDropOpen(
                                                                                    false
                                                                                );
                                                                            }}
                                                                            className="w-full flex items-center gap-2.5 px-3 py-2 text-sm hover:bg-primary-light transition-colors text-left text-text-muted italic"
                                                                        >
                                                                            None (unassigned)
                                                                        </button>
                                                                    </li>
                                                                    {filteredProjects.length ===
                                                                        0 &&
                                                                        projectListForModal.length ===
                                                                            0 && (
                                                                            <li className="px-3 py-3 text-xs text-text-muted text-center">
                                                                                No projects created
                                                                                yet.
                                                                            </li>
                                                                        )}
                                                                    {filteredProjects.map((p) => (
                                                                        <li key={p._id}>
                                                                            <button
                                                                                type="button"
                                                                                onClick={() => {
                                                                                    onChange(
                                                                                        p.name
                                                                                    );
                                                                                    setProjectDropOpen(
                                                                                        false
                                                                                    );
                                                                                }}
                                                                                className="w-full flex items-center gap-2.5 px-3 py-2 text-sm hover:bg-primary-light transition-colors text-left"
                                                                            >
                                                                                <span
                                                                                    className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-colors ${value === p.name ? "bg-primary border-primary" : "border-border bg-surface"}`}
                                                                                >
                                                                                    {value ===
                                                                                        p.name && (
                                                                                        <Check
                                                                                            size={
                                                                                                10
                                                                                            }
                                                                                            className="text-white"
                                                                                        />
                                                                                    )}
                                                                                </span>
                                                                                <span className="text-text-primary flex-1">
                                                                                    {p.name}
                                                                                </span>
                                                                                <span
                                                                                    className={`text-[0.65rem] px-1.5 py-0.5 rounded-full font-medium capitalize ${p.status === "active" ? "bg-teal-light text-teal" : "bg-border text-text-muted"}`}
                                                                                >
                                                                                    {p.status}
                                                                                </span>
                                                                            </button>
                                                                        </li>
                                                                    ))}
                                                                </ul>
                                                            </div>
                                                        )}
                                                    </div>
                                                )}
                                            />
                                        </div>
                                    </div>
                                </Section>

                                <Section
                                    Icon={ClipboardPlus}
                                    title="Task details"
                                    a="#0d9488"
                                    b="#34d399"
                                >
                                    <div className="grid grid-cols-1 gap-4">
                                        <div className="sm:col-span-2">
                                            <label className={labelCls}>
                                                Task Title <span className="text-danger">*</span>
                                            </label>
                                            <input
                                                type="text"
                                                placeholder="e.g. Update village survey form"
                                                className={inputCls(errors.title)}
                                                {...register("title")}
                                            />
                                            <FieldError error={errors.title} />
                                        </div>

                                        <div className="sm:col-span-2">
                                            <label className={labelCls}>
                                                Task Description{" "}
                                                <span className="text-danger">*</span>
                                            </label>
                                            <textarea
                                                rows={3}
                                                placeholder="Describe the task in detail..."
                                                className={inputCls(errors.description)}
                                                {...register("description")}
                                            />
                                            <FieldError error={errors.description} />
                                        </div>
                                        <div className="sm:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-4">
                                            <div>
                                                <label className={labelCls}>
                                                    <Flag
                                                        size={11}
                                                        className="inline -mt-0.5 mr-1"
                                                    />
                                                    Priority
                                                </label>
                                                <div className="flex gap-2">
                                                    {[
                                                        [
                                                            "High",
                                                            "peer-checked:bg-danger peer-checked:border-danger",
                                                        ],
                                                        [
                                                            "Medium",
                                                            "peer-checked:bg-amber peer-checked:border-amber",
                                                        ],
                                                        [
                                                            "Low",
                                                            "peer-checked:bg-teal peer-checked:border-teal",
                                                        ],
                                                    ].map(([v, on]) => (
                                                        <label key={v} className="flex-1">
                                                            <input
                                                                type="radio"
                                                                value={v}
                                                                className="sr-only peer"
                                                                {...register("priority")}
                                                            />
                                                            <span
                                                                className={`block ${pillCls(`border-border text-text-secondary hover:bg-border/40 peer-checked:text-white ${on}`)}`}
                                                            >
                                                                {v}
                                                            </span>
                                                        </label>
                                                    ))}
                                                </div>
                                            </div>
                                            <div>
                                                <label className={labelCls}>Status</label>
                                                <div className="flex gap-2">
                                                    {[
                                                        [
                                                            "Pending",
                                                            "peer-checked:bg-amber peer-checked:border-amber",
                                                        ],
                                                        [
                                                            "In Progress",
                                                            "peer-checked:bg-blue peer-checked:border-blue",
                                                        ],
                                                        [
                                                            "Completed",
                                                            "peer-checked:bg-teal peer-checked:border-teal",
                                                        ],
                                                    ].map(([v, on]) => (
                                                        <label key={v} className="flex-1">
                                                            <input
                                                                type="radio"
                                                                value={v}
                                                                className="sr-only peer"
                                                                {...register("status")}
                                                            />
                                                            <span
                                                                className={`block ${pillCls(`border-border text-text-secondary hover:bg-border/40 peer-checked:text-white !px-1 text-xs ${on}`)}`}
                                                            >
                                                                {v}
                                                            </span>
                                                        </label>
                                                    ))}
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </Section>

                                <Section
                                    Icon={CalendarDays}
                                    title="Schedule"
                                    a="#d97706"
                                    b="#fbbf24"
                                >
                                    <div className="grid grid-cols-2 gap-4">
                                        <div>
                                            <label className={labelCls}>
                                                Start Date <span className="text-danger">*</span>
                                            </label>
                                            <input
                                                type="date"
                                                className={inputCls(errors.startDate)}
                                                {...register("startDate")}
                                            />
                                            <FieldError error={errors.startDate} />
                                        </div>

                                        <div>
                                            <label className={labelCls}>
                                                Deadline <span className="text-danger">*</span>
                                            </label>
                                            <input
                                                type="date"
                                                className={inputCls(errors.deadline)}
                                                {...register("deadline")}
                                            />
                                            <FieldError error={errors.deadline} />
                                        </div>

                                        <div>
                                            <label className={labelCls}>
                                                Start Time <span className="text-danger">*</span>
                                            </label>
                                            <input
                                                type="time"
                                                className={inputCls(errors.startTime)}
                                                {...register("startTime")}
                                            />
                                            <FieldError error={errors.startTime} />
                                        </div>

                                        <div>
                                            <label className={labelCls}>
                                                End Time <span className="text-danger">*</span>
                                            </label>
                                            <input
                                                type="time"
                                                className={inputCls(errors.endTime)}
                                                {...register("endTime")}
                                            />
                                            <FieldError error={errors.endTime} />
                                        </div>
                                    </div>
                                </Section>

                                <Section
                                    Icon={Paperclip}
                                    title="Attachments"
                                    a="#db2777"
                                    b="#fb7185"
                                >
                                    <ResourcesEditor
                                        form={form}
                                        title=""
                                        defaultType="document"
                                        showCategory={false}
                                        emptyHint="No attachments — click Add to attach a link or upload an image, PDF, video or Excel file."
                                    />
                                </Section>
                            </div>
                        </div>

                        {/* Footer */}
                        <div className="flex items-center justify-end gap-2 px-6 py-4 border-t border-border shrink-0">
                            <button
                                type="button"
                                onClick={closeTaskModal}
                                disabled={busy}
                                className="px-4 py-2 rounded-xl border border-border bg-surface text-text-secondary text-sm font-semibold hover:bg-border transition-colors disabled:opacity-50"
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                disabled={busy || (!!editingTask && !isDirty)}
                                className="flex items-center gap-2 px-5 py-2 rounded-xl bg-gradient-to-r from-primary to-primary-dark text-white text-sm font-semibold shadow-[0_4px_12px_rgba(79,70,229,.3)] hover:-translate-y-px hover:shadow-[0_8px_18px_rgba(79,70,229,.4)] disabled:opacity-60 disabled:cursor-not-allowed transition-all min-w-[140px] justify-center"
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
                                        <CheckCircle size={15} />
                                        Save Task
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
