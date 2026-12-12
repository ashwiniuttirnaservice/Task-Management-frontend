"use client";

import { useEffect, useState, useMemo, useTransition, useRef } from "react";
import { useForm, Controller, useWatch } from "react-hook-form";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { zodResolver } from "@hookform/resolvers/zod";
import { useUI } from "@/context/UIContext";
import { createTask, updateTask, revalidateTasks } from "@/actions/taskActions";
import { api } from "@/lib/api";
import { todayISO, initials } from "@/lib/helpers";
import { taskSchema } from "@/lib/schemas";
import { splitResources, uploadResourceFiles } from "@/lib/resourceSubmit";
import ResourcesEditor from "@/components/ResourcesEditor";
import { moduleTreeQuery } from "@/components/ModuleTree";
import { descendantOptions, findRoot, validateModuleName, MODULE_NAME_MAX } from "@/lib/moduleTree";
import { createModule, createSubmodule } from "@/actions/moduleActions";
import { Modal } from "@/components/Modal";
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
    FolderTree,
    CalendarDays,
    Paperclip,
    Flag,
} from "lucide-react";

const DEFAULTS = {
    assignedMembers: [],
    projectName: "",
    projectId: "",
    moduleId: "",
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
        taskModalDefaults,
        closeTaskModal,
        showToast,
        teamListForModal = [],
        projectListForModal = [],
        refetchTeamForModal,
        refetchProjectsForModal,
        refetchingTeam,
        refetchingProjects,
    } = useUI();

    const queryClient = useQueryClient();
    // inline "New module" row
    const [newModule, setNewModule] = useState(null); // null | { name, parentId, error, busy }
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
        setValue,
        formState: { errors, isDirty },
    } = form;

    // Project -> module cascade. projectId is set when a project is picked; legacy tasks only
    // have a projectName, so fall back to matching the name in the project list.
    const watchedProjectId = useWatch({ control, name: "projectId" });
    const watchedProjectName = useWatch({ control, name: "projectName" });
    const effectiveProjectId =
        watchedProjectId ||
        (watchedProjectName
            ? (projectListForModal.find((p) => p.name === watchedProjectName)?._id ?? "")
            : "");
    const { data: moduleTree = [], isLoading: modulesLoading } = useQuery({
        ...moduleTreeQuery(effectiveProjectId),
        enabled: taskModalOpen && !!effectiveProjectId,
    });
    // top-level modules only; submodules are picked in their own dropdown below it
    const moduleOptions = moduleTree;

    async function handleCreateModule() {
        const name = newModule.name.trim();
        const problem = validateModuleName(name);
        if (problem) return setNewModule((m) => ({ ...m, error: problem }));
        setNewModule((m) => ({ ...m, busy: true, error: "" }));
        const result = newModule.parentId
            ? await createSubmodule(newModule.parentId, { name })
            : await createModule(effectiveProjectId, { name });
        if (result.error) return setNewModule((m) => ({ ...m, busy: false, error: result.error }));
        await queryClient.invalidateQueries({ queryKey: ["modules"] });
        setValue("moduleId", result.data.module._id, { shouldDirty: true }); // select it for this task
        setNewModule(null);
        showToast?.(newModule.parentId ? "Submodule created." : "Module created.");
    }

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
        document.addEventListener("mousedown", handler, true);
        return () => document.removeEventListener("mousedown", handler, true);
    }, []);

    useEffect(() => {
        if (!taskModalOpen) return;
        setMemberDropOpen(false);
        setProjectDropOpen(false);
        setMemberSearch("");
        setProjectSearch("");
        setUploadState(null);
        setNewModule(null);
        if (editingTask) {
            // assignedMembers may be populated objects or bare id strings
            const members = (editingTask.assignedMembers || []).map((m) =>
                typeof m === "object" ? (m._id?.toString() ?? m._id) : m
            );
            reset({
                assignedMembers: members,
                projectName: editingTask.projectName || "",
                projectId: editingTask.projectId || "",
                moduleId: editingTask.moduleId || "",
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
            reset({ ...DEFAULTS, startDate: todayISO(), ...(taskModalDefaults ?? {}) });
        }
    }, [taskModalOpen, editingTask, taskModalDefaults, reset]);

    function onSubmit(data) {
        setServerError(null);

        // new files are uploaded after the task is saved; everything else goes in the JSON
        const { newFiles, jsonResources } = splitResources(data.resources);
        const payload = {
            ...data,
            resources: jsonResources,
            projectId: effectiveProjectId || null,
            // a module only makes sense inside its project
            moduleId: effectiveProjectId ? data.moduleId || null : null,
        };

        startTransition(async () => {
            // 1) save the task (links + already-uploaded files)
            const result = editingTask
                ? await updateTask(editingTask._id, payload)
                : await createTask(payload);

            if (result.error) {
                setServerError(result.error);
                return;
            }
            // module task-count badges depend on tasks
            queryClient.invalidateQueries({ queryKey: ["modules"] });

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
        <Modal isOpen={taskModalOpen} onClose={busy ? undefined : closeTaskModal} size="2xl">
            <form
                onSubmit={handleSubmit(onSubmit, onInvalid)}
                noValidate
                autoComplete="off"
                className="flex flex-col min-h-0"
            >
                <Modal.Header
                    title={editingTask ? "Edit Task" : "Add New Task"}
                    subtitle={
                        editingTask
                            ? "Update the details below"
                            : "Fill in the details and assign it to your team"
                    }
                    icon={editingTask ? Pencil : ClipboardPlus}
                    onClose={busy ? null : closeTaskModal}
                    headerColor="linear-gradient(135deg, #4f46e5, #8b5cf6)"
                />

                <Modal.Body>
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
                                            Assigned Members <span className="text-danger">*</span>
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
                                                className={refetchingTeam ? "animate-spin" : ""}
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
                                                                {filteredMembers.length === 0 && (
                                                                    <li className="px-3 py-3 text-xs text-text-muted text-center">
                                                                        {eligibleMembers.length ===
                                                                        0
                                                                            ? "No active members found."
                                                                            : "No matches."}
                                                                    </li>
                                                                )}
                                                                {filteredMembers.map((m) => {
                                                                    const id =
                                                                        m._id?.toString() ?? m._id;
                                                                    const checked =
                                                                        value.includes(id);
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
                                                                                    onChange(next);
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
                                                                                    {m.name}
                                                                                </span>
                                                                                <span className="text-[0.65rem] text-text-muted capitalize">
                                                                                    {m.position}
                                                                                </span>
                                                                            </button>
                                                                        </li>
                                                                    );
                                                                })}
                                                            </ul>
<div className="flex justify-end px-3 py-1.5 border-t border-border">
    <button type="button" onClick={() => setMemberDropOpen(false)} className="text-xs font-semibold text-primary hover:underline">Done</button>
</div>
                                                        </div>
                                                    )}
                                                </div>

                                                {/* Selected tags */}
                                                <div className="flex flex-wrap gap-1.5 min-h-[2rem]">
                                                    {value.map((id) => {
                                                        const member = teamListForModal.find(
                                                            (m) =>
                                                                (m._id?.toString() ?? m._id) === id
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
                                                                                (v) => v !== id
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
                                                className={refetchingProjects ? "animate-spin" : ""}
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
                                                        {value || "Select project (optional)"}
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
                                                                    setProjectSearch(e.target.value)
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
                                                                        setValue("projectId", "", { shouldDirty: true });
                                                                        setValue("moduleId", "", { shouldDirty: true });
                                                                        setProjectDropOpen(false);
                                                                    }}
                                                                    className="w-full flex items-center gap-2.5 px-3 py-2 text-sm hover:bg-primary-light transition-colors text-left text-text-muted italic"
                                                                >
                                                                    None (unassigned)
                                                                </button>
                                                            </li>
                                                            {filteredProjects.length === 0 &&
                                                                projectListForModal.length ===
                                                                    0 && (
                                                                    <li className="px-3 py-3 text-xs text-text-muted text-center">
                                                                        No projects created yet.
                                                                    </li>
                                                                )}
                                                            {filteredProjects.map((p) => (
                                                                <li key={p._id}>
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => {
                                                                            onChange(p.name);
                                                                            if (p._id !== effectiveProjectId)
                                                                                setValue("moduleId", "", { shouldDirty: true });
                                                                            setValue("projectId", p._id, { shouldDirty: true });
                                                                            setProjectDropOpen(
                                                                                false
                                                                            );
                                                                        }}
                                                                        className="w-full flex items-center gap-2.5 px-3 py-2 text-sm hover:bg-primary-light transition-colors text-left"
                                                                    >
                                                                        <span
                                                                            className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-colors ${value === p.name ? "bg-primary border-primary" : "border-border bg-surface"}`}
                                                                        >
                                                                            {value === p.name && (
                                                                                <Check
                                                                                    size={10}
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

                                {/* Module + Submodule (depend on the project above) */}
                                <Controller
                                    name="moduleId"
                                    control={control}
                                    render={({ field: { value, onChange } }) => {
                                        const root = value ? findRoot(moduleTree, value) : null;
                                        const subs = descendantOptions(root);
                                        const subValue = root && value !== root._id ? value : "";
                                        const noProject = !effectiveProjectId;
                                        const moduleDisabled = noProject || modulesLoading || moduleTree.length === 0;
                                        const moduleHint = noProject
                                            ? "Select a project first"
                                            : modulesLoading
                                              ? "Loading modules…"
                                              : moduleTree.length === 0
                                                ? "This project has no modules yet"
                                                : "No module";
                                        const startNew = (parent) =>
                                            setNewModule({
                                                name: "",
                                                parentId: parent?._id ?? "",
                                                parentName: parent?.name ?? "",
                                                error: "",
                                                busy: false,
                                            });
                                        // the module/submodule a new submodule would go inside: the picked submodule, else the module
                                        const subParent = subValue ? subs.find((x) => x._id === subValue) : root;
                                        return (
                                            <>
                                                <div>
                                                    <div className="flex items-center justify-between mb-1.5">
                                                        <label
                                                            className="block text-xs font-semibold text-text-secondary"
                                                            htmlFor="task-module"
                                                        >
                                                            <FolderTree size={11} className="inline -mt-0.5 mr-1" />
                                                            Module
                                                        </label>
                                                        <button
                                                            type="button"
                                                            disabled={noProject || !!newModule}
                                                            onClick={() => startNew(null)}
                                                            title={noProject ? "Select a project first" : "Create a module in this project"}
                                                            className="text-xs font-semibold text-primary hover:underline disabled:opacity-40 disabled:no-underline disabled:cursor-not-allowed"
                                                        >
                                                            + New module
                                                        </button>
                                                    </div>
                                                    <select
                                                        id="task-module"
                                                        value={root?._id ?? ""}
                                                        disabled={moduleDisabled}
                                                        onChange={(e) => onChange(e.target.value)}
                                                        className={`${inputCls(false)} disabled:opacity-60 disabled:cursor-not-allowed`}
                                                    >
                                                        <option value="">{moduleHint}</option>
                                                        {moduleOptions.map((m) => (
                                                            <option key={m._id} value={m._id}>
                                                                {m.name}
                                                            </option>
                                                        ))}
                                                    </select>
                                                </div>

                                                <div>
                                                    <div className="flex items-center justify-between mb-1.5">
                                                        <label
                                                            className="block text-xs font-semibold text-text-secondary"
                                                            htmlFor="task-submodule"
                                                        >
                                                            <FolderTree size={11} className="inline -mt-0.5 mr-1" />
                                                            Submodule
                                                        </label>
                                                        <button
                                                            type="button"
                                                            disabled={!root || !!newModule}
                                                            onClick={() => startNew(subParent)}
                                                            title={root ? `Create a submodule inside "${subParent?.name}"` : "Select a module first"}
                                                            className="text-xs font-semibold text-primary hover:underline disabled:opacity-40 disabled:no-underline disabled:cursor-not-allowed"
                                                        >
                                                            + New submodule
                                                        </button>
                                                    </div>
                                                    <select
                                                        id="task-submodule"
                                                        value={subValue}
                                                        disabled={!root || subs.length === 0}
                                                        onChange={(e) => onChange(e.target.value || root._id)}
                                                        className={`${inputCls(false)} disabled:opacity-60 disabled:cursor-not-allowed`}
                                                    >
                                                        <option value="">
                                                            {!root
                                                                ? "Select a module first"
                                                                : subs.length === 0
                                                                  ? "This module has no submodules yet"
                                                                  : "No submodule"}
                                                        </option>
                                                        {subs.map((m) => (
                                                            <option key={m._id} value={m._id}>
                                                                {"\u00A0\u00A0".repeat(m.depth - 1) + (m.depth > 1 ? "↳ " : "") + m.name}
                                                            </option>
                                                        ))}
                                                    </select>
                                                </div>
                                            </>
                                        );
                                    }}
                                />

                                {newModule && (
                                    <div className="sm:col-span-2 rounded-xl border border-primary/30 bg-primary-light/40 p-3 space-y-2">
                                        <p className="text-xs font-semibold text-text-secondary">
                                            {newModule.parentId
                                                ? `New submodule inside "${newModule.parentName}"`
                                                : "New module"}
                                        </p>
                                        <input
                                            autoFocus
                                            type="text"
                                            aria-label={newModule.parentId ? "New submodule name" : "New module name"}
                                            placeholder={newModule.parentId ? "Submodule name" : "Module name"}
                                            value={newModule.name}
                                            maxLength={MODULE_NAME_MAX + 20}
                                            onChange={(e) =>
                                                setNewModule((m) => ({ ...m, name: e.target.value, error: "" }))
                                            }
                                            onKeyDown={(e) => {
                                                if (e.key === "Enter") {
                                                    e.preventDefault(); // don't submit the task form
                                                    handleCreateModule();
                                                } else if (e.key === "Escape") {
                                                    e.preventDefault();
                                                    e.stopPropagation(); // don't close the whole modal
                                                    setNewModule(null);
                                                }
                                            }}
                                            className={inputCls(newModule.error)}
                                        />
                                        {newModule.error && (
                                            <p className="text-xs text-danger" role="alert">
                                                {newModule.error}
                                            </p>
                                        )}
                                        <div className="flex justify-end gap-2">
                                            <button
                                                type="button"
                                                onClick={() => setNewModule(null)}
                                                className="px-3 py-1.5 rounded-lg text-xs font-semibold text-text-secondary hover:bg-border/50"
                                            >
                                                Cancel
                                            </button>
                                            <button
                                                type="button"
                                                disabled={newModule.busy}
                                                onClick={handleCreateModule}
                                                className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-primary text-white hover:bg-primary-dark disabled:opacity-60"
                                            >
                                                {newModule.busy ? "Creating…" : "Create & select"}
                                            </button>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </Section>

                        <Section Icon={ClipboardPlus} title="Task details" a="#0d9488" b="#34d399">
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
                                        Task Description <span className="text-danger">*</span>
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
                                            <Flag size={11} className="inline -mt-0.5 mr-1" />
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

                        <Section Icon={CalendarDays} title="Schedule" a="#d97706" b="#fbbf24">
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

                        <Section Icon={Paperclip} title="Attachments" a="#db2777" b="#fb7185">
                            <ResourcesEditor
                                form={form}
                                title=""
                                defaultType="document"
                                showCategory={false}
                                emptyHint="No attachments — click Add to attach a link or upload an image, PDF, video or Excel file."
                            />
                        </Section>
                    </div>
                </Modal.Body>

                <Modal.Footer>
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
                </Modal.Footer>
            </form>
        </Modal>
    );
}
