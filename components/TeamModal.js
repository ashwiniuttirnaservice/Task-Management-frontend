"use client";

import { useEffect, useState, useMemo, useTransition, useRef } from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useUI } from "@/context/UIContext";
import { createMember, updateMember } from "@/actions/teamActions";
import { memberSchema } from "@/lib/schemas";
import { useModalAnimation } from "@/hooks/useModalAnimation";
import {
    Pencil,
    UserPlus,
    X,
    CheckCircle,
    ChevronDown,
    Check,
    Search,
    KeyRound,
    User,
    Briefcase,
    Phone,
    FolderOpen,
} from "lucide-react";

const NEW_VALUE = "__new__";
const ROLE_OPTIONS = ["employee", "admin"];
const POSITION_OPTIONS = ["intern", "frontend", "backend", "fullStack"];
const POSITION_LABELS = {
    intern: "Intern",
    frontend: "Frontend",
    backend: "Backend",
    fullStack: "Full Stack",
};

const inputCls = (err) =>
    `w-full rounded-xl border ${err ? "border-danger" : "border-border"} bg-surface text-text-primary text-sm px-3 py-2.5 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all placeholder:text-text-muted`;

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

export default function TeamModal() {
    const {
        teamModalOpen,
        editingMember,
        closeTeamModal,
        teamListForModal = [],
        projectListForModal = [],
        showToast,
    } = useUI();

    const { isVisible, backdropClass, contentClass } = useModalAnimation(teamModalOpen);

    const [serverError, setServerError] = useState(null);
    const [isPending, startTransition] = useTransition();
    const [nameChoice, setNameChoice] = useState(NEW_VALUE);
    const [dropdownOpen, setDropdownOpen] = useState(false);
    const [projSearch, setProjSearch] = useState("");
    const dropdownRef = useRef(null);

    const {
        register,
        handleSubmit,
        control,
        setValue,
        reset,
        formState: { errors, isDirty },
    } = useForm({
        resolver: zodResolver(memberSchema),
        defaultValues: {
            name: "",
            workingEmail: "",
            personalEmail: "",
            contactNumber: "",
            alternateNumber: "",
            role: "employee",
            position: "intern",
            projects: [],
            isActive: true,
            password: "",
        },
    });

    const existingNames = useMemo(
        () =>
            teamListForModal
                .map((m) => m.name)
                .filter((n) => n !== editingMember?.name)
                .sort(),
        [teamListForModal, editingMember]
    );

    // projects from member are populated objects {_id, name, key}
    const selectedInitialIds = useMemo(() => {
        if (!editingMember) return [];
        return (editingMember.projects || []).map((p) =>
            typeof p === "string" ? p : p._id?.toString()
        );
    }, [editingMember]);

    useEffect(() => {
        if (!teamModalOpen) return;
        setNameChoice(NEW_VALUE);
        setDropdownOpen(false);
        setProjSearch("");
        setServerError(null);
        reset({
            name: editingMember?.name ?? "",
            workingEmail: editingMember?.workingEmail ?? "",
            personalEmail: editingMember?.personalEmail ?? "",
            contactNumber: editingMember?.contactNumber ?? "",
            alternateNumber: editingMember?.alternateNumber ?? "",
            role: editingMember?.role ?? "employee",
            position: editingMember?.position ?? "intern",
            projects: selectedInitialIds,
            isActive: editingMember?.isActive ?? true,
            password: "",
        });
    }, [teamModalOpen, editingMember, selectedInitialIds, reset]);

    // close dropdown on outside click
    useEffect(() => {
        if (!dropdownOpen) return;
        function handler(e) {
            if (dropdownRef.current && !dropdownRef.current.contains(e.target))
                setDropdownOpen(false);
        }
        document.addEventListener("mousedown", handler);
        return () => document.removeEventListener("mousedown", handler);
    }, [dropdownOpen]);

    if (!isVisible) return null;

    function handleNameChoice(value) {
        setNameChoice(value);
        setValue("name", value === NEW_VALUE ? "" : value, { shouldDirty: true });
    }

    function toggleProject(id, onChange, current) {
        const next = current.includes(id) ? current.filter((x) => x !== id) : [...current, id];
        onChange(next);
    }

    function removeProject(id, onChange, current) {
        onChange(current.filter((x) => x !== id));
    }

    function onSubmit(data) {
        setServerError(null);
        // Strip empty password so the backend doesn't overwrite with blank
        const payload = { ...data };
        if (!payload.password) delete payload.password;
        startTransition(async () => {
            const result = editingMember
                ? await updateMember(editingMember._id, payload)
                : await createMember(payload);
            if (result.error) setServerError(result.error);
            else {
                showToast?.(editingMember ? "Member updated." : "Member added.");
                closeTeamModal();
            }
        });
    }

    function onInvalid() {
        setServerError("Please fix the highlighted fields before saving.");
    }

    const filteredProjects = projectListForModal.filter(
        (p) => !projSearch || p.name.toLowerCase().includes(projSearch.toLowerCase())
    );

    return (
        <>
            <div
                className={`fixed inset-0 z-[1040] bg-black/50 backdrop-blur-[2px] ${backdropClass}`}
                onClick={isPending ? undefined : closeTeamModal}
            />

            {/* This layer sits above the backdrop, so it must handle outside clicks itself. */}
            <div
                className="fixed inset-0 z-[1050] flex items-center justify-center p-4"
                onMouseDown={(e) => {
                    if (e.target === e.currentTarget && !isPending) closeTeamModal();
                }}
            >
                <div
                    className={`bg-surface rounded-3xl shadow-lg w-full max-w-2xl border border-border max-h-[90vh] flex flex-col overflow-hidden ${contentClass}`}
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
                                    {editingMember ? <Pencil size={18} /> : <UserPlus size={18} />}
                                </span>
                                <div>
                                    <h2 className="font-semibold leading-tight">
                                        {editingMember ? "Edit Team Member" : "Add Team Member"}
                                    </h2>
                                    <p className="text-xs text-white/75">
                                        {editingMember
                                            ? "Update the details below"
                                            : "Fill in the details to add a new member"}
                                    </p>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={closeTeamModal}
                                disabled={isPending}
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
                                {/* Basic info */}
                                <Section Icon={User} title="Basic info" a="#4f46e5" b="#8b5cf6">
                                    <div className="space-y-4">
                                        <div>
                                            <label className={labelCls}>
                                                Employee Name <span className="text-danger">*</span>
                                            </label>
                                            <select
                                                className={inputCls(false)}
                                                value={nameChoice}
                                                onChange={(e) => handleNameChoice(e.target.value)}
                                            >
                                                <option value={NEW_VALUE}>
                                                    + Add New Employee
                                                </option>
                                                {existingNames.map((n) => (
                                                    <option key={n} value={n}>
                                                        {n}
                                                    </option>
                                                ))}
                                            </select>
                                            {nameChoice === NEW_VALUE && (
                                                <input
                                                    type="text"
                                                    placeholder="e.g. Priya Sharma"
                                                    className={`mt-2 ${inputCls(errors.name)}`}
                                                    {...register("name")}
                                                />
                                            )}
                                            <FieldError error={errors.name} />
                                        </div>

                                        {/* Active toggle (edit only) */}
                                        {editingMember && (
                                            <div className="flex items-center gap-3 rounded-xl border border-border px-3 py-2.5">
                                                <input
                                                    type="checkbox"
                                                    id="isActive"
                                                    className="w-4 h-4 rounded accent-primary cursor-pointer"
                                                    {...register("isActive")}
                                                />
                                                <label
                                                    htmlFor="isActive"
                                                    className="text-sm text-text-primary cursor-pointer"
                                                >
                                                    Active member
                                                </label>
                                                <span className="text-xs text-text-muted">
                                                    (uncheck to mark as inactive)
                                                </span>
                                            </div>
                                        )}
                                    </div>
                                </Section>

                                {/* Role & position */}
                                <Section
                                    Icon={Briefcase}
                                    title="Role & position"
                                    a="#0d9488"
                                    b="#34d399"
                                >
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                        <div>
                                            <label className={labelCls}>
                                                Role <span className="text-danger">*</span>
                                            </label>
                                            <select
                                                className={inputCls(false)}
                                                {...register("role")}
                                            >
                                                {ROLE_OPTIONS.map((r) => (
                                                    <option key={r} value={r}>
                                                        {r.charAt(0).toUpperCase() + r.slice(1)}
                                                    </option>
                                                ))}
                                            </select>
                                        </div>

                                        <div>
                                            <label className={labelCls}>
                                                Position <span className="text-danger">*</span>
                                            </label>
                                            <select
                                                className={inputCls(false)}
                                                {...register("position")}
                                            >
                                                {POSITION_OPTIONS.map((p) => (
                                                    <option key={p} value={p}>
                                                        {POSITION_LABELS[p]}
                                                    </option>
                                                ))}
                                            </select>
                                        </div>
                                    </div>
                                </Section>

                                {/* Contact */}
                                <Section Icon={Phone} title="Contact" a="#d97706" b="#fbbf24">
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                        <div>
                                            <label className={labelCls}>Working Email</label>
                                            <input
                                                type="email"
                                                placeholder="priya@uttirna.in"
                                                className={inputCls(errors.workingEmail)}
                                                {...register("workingEmail")}
                                            />
                                            <FieldError error={errors.workingEmail} />
                                        </div>

                                        <div>
                                            <label className={labelCls}>Personal Email</label>
                                            <input
                                                type="email"
                                                placeholder="priya@gmail.com"
                                                className={inputCls(errors.personalEmail)}
                                                {...register("personalEmail")}
                                            />
                                            <FieldError error={errors.personalEmail} />
                                        </div>

                                        <div>
                                            <label className={labelCls}>Contact Number</label>
                                            <input
                                                type="tel"
                                                placeholder="+91 98765 43210"
                                                className={inputCls(errors.contactNumber)}
                                                {...register("contactNumber")}
                                            />
                                            <FieldError error={errors.contactNumber} />
                                        </div>

                                        <div>
                                            <label className={labelCls}>Alternate Number</label>
                                            <input
                                                type="tel"
                                                placeholder="+91 98765 43210"
                                                className={inputCls(errors.alternateNumber)}
                                                {...register("alternateNumber")}
                                            />
                                            <FieldError error={errors.alternateNumber} />
                                        </div>
                                    </div>
                                </Section>

                                {/* Login */}
                                <Section
                                    Icon={KeyRound}
                                    title="Login access"
                                    a="#db2777"
                                    b="#fb7185"
                                >
                                    <label className={labelCls}>
                                        Login Password
                                        <span className="ml-1.5 text-text-muted font-normal">
                                            {editingMember
                                                ? "— leave blank to keep existing; fill to reset"
                                                : "— employee will receive this by email"}
                                        </span>
                                    </label>
                                    <input
                                        type="text"
                                        placeholder="e.g. Welcome@123"
                                        className={inputCls(errors.password)}
                                        {...register("password")}
                                        autoComplete="off"
                                    />
                                    <FieldError error={errors.password} />
                                </Section>

                                {/* Projects multi-select */}
                                <Section
                                    Icon={FolderOpen}
                                    title="Assigned projects"
                                    a="#2563eb"
                                    b="#60a5fa"
                                >
                                    <Controller
                                        name="projects"
                                        control={control}
                                        render={({ field: { value, onChange } }) => (
                                            <div className="space-y-2">
                                                {/* Trigger button */}
                                                <div className="relative" ref={dropdownRef}>
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            setDropdownOpen((o) => !o);
                                                            setProjSearch("");
                                                        }}
                                                        className="w-full flex items-center justify-between gap-2 rounded-xl border border-border bg-surface text-text-primary text-sm px-3 py-2.5 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all"
                                                    >
                                                        <span className="text-text-muted">
                                                            {value.length === 0
                                                                ? "Select projects…"
                                                                : `${value.length} project${value.length !== 1 ? "s" : ""} selected`}
                                                        </span>
                                                        <ChevronDown
                                                            size={14}
                                                            className={`text-text-muted transition-transform ${dropdownOpen ? "rotate-180" : ""}`}
                                                        />
                                                    </button>

                                                    {/* Dropdown panel */}
                                                    {dropdownOpen && (
                                                        <div className="absolute z-50 mt-1 w-full bg-surface border border-border rounded-xl shadow-lg overflow-hidden">
                                                            {/* Search */}
                                                            <div className="flex items-center gap-2 px-3 py-2 border-b border-border">
                                                                <Search
                                                                    size={13}
                                                                    className="text-text-muted shrink-0"
                                                                />
                                                                <input
                                                                    autoFocus
                                                                    type="text"
                                                                    placeholder="Search projects…"
                                                                    value={projSearch}
                                                                    onChange={(e) =>
                                                                        setProjSearch(
                                                                            e.target.value
                                                                        )
                                                                    }
                                                                    className="flex-1 text-sm bg-transparent outline-none text-text-primary placeholder:text-text-muted"
                                                                />
                                                            </div>

                                                            {/* List */}
                                                            <ul className="max-h-48 overflow-y-auto py-1">
                                                                {filteredProjects.length === 0 && (
                                                                    <li className="px-3 py-3 text-xs text-text-muted text-center">
                                                                        {projectListForModal.length ===
                                                                        0
                                                                            ? "No projects created yet."
                                                                            : "No matches."}
                                                                    </li>
                                                                )}
                                                                {filteredProjects.map((proj) => {
                                                                    const checked = value.includes(
                                                                        proj._id
                                                                    );
                                                                    return (
                                                                        <li key={proj._id}>
                                                                            <button
                                                                                type="button"
                                                                                onClick={() =>
                                                                                    toggleProject(
                                                                                        proj._id,
                                                                                        onChange,
                                                                                        value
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
                                                                                <span className="text-text-primary flex-1">
                                                                                    {proj.name}
                                                                                </span>
                                                                                {proj.key && (
                                                                                    <span className="text-[0.65rem] font-mono text-text-muted px-1.5 py-0.5 rounded border border-border">
                                                                                        {proj.key}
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
                                                        const proj = projectListForModal.find(
                                                            (p) => p._id === id
                                                        );
                                                        if (!proj) return null;
                                                        return (
                                                            <span
                                                                key={id}
                                                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-primary-light text-primary border border-primary/20"
                                                            >
                                                                {proj.name}
                                                                <button
                                                                    type="button"
                                                                    onClick={() =>
                                                                        removeProject(
                                                                            id,
                                                                            onChange,
                                                                            value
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
                                                            No projects assigned.
                                                        </span>
                                                    )}
                                                </div>
                                            </div>
                                        )}
                                    />
                                </Section>
                            </div>
                        </div>

                        {/* Footer */}
                        <div className="flex items-center justify-end gap-2 px-6 py-4 border-t border-border shrink-0">
                            <button
                                type="button"
                                onClick={closeTeamModal}
                                disabled={isPending}
                                className="px-4 py-2 rounded-xl border border-border bg-surface text-text-secondary text-sm font-semibold hover:bg-border transition-colors disabled:opacity-50"
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                disabled={isPending || (!!editingMember && !isDirty)}
                                className="flex items-center gap-2 px-5 py-2 rounded-xl bg-gradient-to-r from-primary to-primary-dark text-white text-sm font-semibold shadow-[0_4px_12px_rgba(79,70,229,.3)] hover:-translate-y-px hover:shadow-[0_8px_18px_rgba(79,70,229,.4)] disabled:opacity-60 disabled:cursor-not-allowed transition-all min-w-[140px] justify-center"
                            >
                                {isPending ? (
                                    <>
                                        <span className="w-3.5 h-3.5 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                                        Saving…
                                    </>
                                ) : (
                                    <>
                                        <CheckCircle size={15} />
                                        Save Member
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
