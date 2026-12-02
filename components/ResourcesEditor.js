"use client";

// frontend/components/ResourcesEditor.js
// Reusable "links + file uploads" editor for any react-hook-form form
// that has a `resources` array (TaskModal now; ProjectModal can use it too).

import { useEffect, useRef, useState } from "react";
import { useFieldArray, Controller } from "react-hook-form";
import {
    RESOURCE_TYPES,
    MAX_FILE_MB,
    ACCEPT,
    detectResourceType,
    formatSize,
    newResource,
} from "@/lib/resourceUtils";
import { Plus, X, Link2, Upload, FileText, ExternalLink } from "lucide-react";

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

const inputCls = (err) =>
    `w-full rounded-xl border ${err ? "border-danger" : "border-border"} bg-surface text-text-primary text-sm px-3 py-2.5 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all placeholder:text-text-muted`;

const labelCls = "block text-xs font-semibold text-text-secondary mb-1.5";

function FieldError({ error }) {
    if (!error) return null;
    return <p className="text-xs text-danger mt-1">{error.message}</p>;
}

/* ---------- picker for a NEW file ---------- */
function FilePicker({ file, onPick, onClear, error }) {
    const inputRef = useRef(null);
    const [preview, setPreview] = useState(null);

    useEffect(() => {
        if (file && file.type?.startsWith("image/")) {
            const u = URL.createObjectURL(file);
            setPreview(u);
            return () => URL.revokeObjectURL(u);
        }
        setPreview(null);
    }, [file]);

    return (
        <div>
            <input
                ref={inputRef}
                type="file"
                accept={ACCEPT}
                className="hidden"
                onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) onPick(f);
                    e.target.value = ""; // allow re-picking the same file
                }}
            />
            {!file ? (
                <button
                    type="button"
                    onClick={() => inputRef.current?.click()}
                    className={`w-full flex flex-col items-center justify-center gap-1 py-5 rounded-xl border border-dashed ${error ? "border-danger" : "border-border"} text-text-muted hover:border-primary hover:text-primary hover:bg-primary-light transition-colors`}
                >
                    <Upload size={18} />
                    <span className="text-xs font-semibold">Choose a file to upload</span>
                    <span className="text-[0.65rem]">
                        Image, PDF, video, Excel/CSV, Word, PPT · max {MAX_FILE_MB}MB
                    </span>
                </button>
            ) : (
                <div className="flex items-center gap-3 p-2.5 rounded-xl border border-border bg-surface">
                    {preview ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                            src={preview}
                            alt=""
                            className="w-10 h-10 rounded-lg object-cover shrink-0"
                        />
                    ) : (
                        <span className="w-10 h-10 rounded-lg bg-primary-light text-primary flex items-center justify-center shrink-0">
                            <FileText size={16} />
                        </span>
                    )}
                    <div className="min-w-0 flex-1">
                        <p className="text-sm text-text-primary truncate">{file.name}</p>
                        <p className="text-xs text-text-muted">{formatSize(file.size)}</p>
                    </div>
                    <button
                        type="button"
                        onClick={() => inputRef.current?.click()}
                        className="text-xs font-semibold text-primary hover:underline shrink-0"
                    >
                        Change
                    </button>
                    <button
                        type="button"
                        onClick={onClear}
                        className="w-6 h-6 rounded-lg flex items-center justify-center text-text-muted hover:bg-danger-light hover:text-danger transition-colors shrink-0"
                        title="Remove file"
                    >
                        <X size={12} />
                    </button>
                </div>
            )}
            <FieldError error={error} />
        </div>
    );
}

/* ---------- display for a file that is ALREADY uploaded ---------- */
function ExistingFile({ row }) {
    const isImage = row.mimeType?.startsWith("image/");
    return (
        <div className="flex items-center gap-3 p-2.5 rounded-xl border border-border bg-surface">
            {isImage ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={row.url} alt="" className="w-10 h-10 rounded-lg object-cover shrink-0" />
            ) : (
                <span className="w-10 h-10 rounded-lg bg-primary-light text-primary flex items-center justify-center shrink-0">
                    <FileText size={16} />
                </span>
            )}
            <div className="min-w-0 flex-1">
                <p className="text-sm text-text-primary truncate">{row.fileName || row.title}</p>
                <p className="text-xs text-text-muted">
                    Uploaded{row.size ? ` · ${formatSize(row.size)}` : ""}
                </p>
            </div>
            <a
                href={row.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1 text-xs font-semibold text-primary hover:underline shrink-0"
            >
                Open <ExternalLink size={11} />
            </a>
        </div>
    );
}

/**
 * @param form        the object returned by useForm()
 * @param title       heading, e.g. "Attachments"
 * @param defaultType type preselected for a new row
 * @param showCategory show the Category select (projects: yes, tasks: no)
 */
export default function ResourcesEditor({
    form,
    title = "Resources",
    defaultType = "other",
    showCategory = true,
    emptyHint = "No items yet — click Add to attach a link or upload an image, PDF, video or Excel file.",
}) {
    const {
        register,
        control,
        watch,
        setValue,
        getValues,
        setError,
        clearErrors,
        formState: { errors },
    } = form;

    const { fields, append, remove } = useFieldArray({ control, name: "resources" });
    const resources = watch("resources");

    return (
        <div>
            <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-semibold text-text-secondary uppercase tracking-wider">
                    {title}
                </span>
                <button
                    type="button"
                    onClick={() => append(newResource(defaultType))}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border bg-surface text-text-secondary text-xs font-semibold hover:bg-primary-light hover:text-primary hover:border-primary transition-colors"
                >
                    <Plus size={13} /> Add
                </button>
            </div>

            {fields.length === 0 && (
                <p className="text-xs text-text-muted py-3 text-center border border-dashed border-border rounded-xl">
                    {emptyHint}
                </p>
            )}

            <div className="space-y-3">
                {fields.map((field, i) => {
                    const row = resources?.[i] ?? {};
                    const isExistingUpload = row.source === "upload" && !!row._id;
                    const fileErr = errors.resources?.[i]?.file;

                    return (
                        <div
                            key={field.id}
                            className="relative p-4 rounded-xl border border-border bg-surface"
                        >
                            {/* hidden values that must survive submit */}
                            <input type="hidden" {...register(`resources.${i}._id`)} />
                            <input type="hidden" {...register(`resources.${i}.fileName`)} />
                            <input type="hidden" {...register(`resources.${i}.mimeType`)} />
                            <input
                                type="hidden"
                                {...register(`resources.${i}.size`, { valueAsNumber: true })}
                            />

                            <button
                                type="button"
                                onClick={() => remove(i)}
                                className="absolute top-3 right-3 w-6 h-6 rounded-lg flex items-center justify-center text-text-muted hover:bg-danger-light hover:text-danger transition-colors"
                                title="Remove"
                            >
                                <X size={12} />
                            </button>

                            {/* Link / Upload toggle (not for already uploaded files) */}
                            <Controller
                                name={`resources.${i}.source`}
                                control={control}
                                render={({ field: { value, onChange } }) =>
                                    isExistingUpload ? null : (
                                        <div className="inline-flex rounded-lg border border-border p-0.5 mb-3">
                                            {[
                                                ["link", "Link", Link2],
                                                ["upload", "Upload file", Upload],
                                            ].map(([v, label, Icon]) => (
                                                <button
                                                    key={v}
                                                    type="button"
                                                    onClick={() => {
                                                        onChange(v);
                                                        if (v === "link") {
                                                            setValue(
                                                                `resources.${i}.file`,
                                                                undefined,
                                                                { shouldDirty: true }
                                                            );
                                                        } else {
                                                            setValue(`resources.${i}.url`, "", {
                                                                shouldDirty: true,
                                                            });
                                                        }
                                                    }}
                                                    className={`flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-semibold transition-colors ${value === v ? "bg-primary text-white" : "text-text-secondary hover:text-primary"}`}
                                                >
                                                    <Icon size={12} /> {label}
                                                </button>
                                            ))}
                                        </div>
                                    )
                                }
                            />

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pr-8">
                                <div>
                                    <label className={labelCls}>Title</label>
                                    <input
                                        className={inputCls(errors.resources?.[i]?.title)}
                                        placeholder="e.g. Design reference"
                                        {...register(`resources.${i}.title`)}
                                    />
                                    <FieldError error={errors.resources?.[i]?.title} />
                                </div>

                                <div className={showCategory ? "grid grid-cols-2 gap-2" : ""}>
                                    <div>
                                        <label className={labelCls}>Type</label>
                                        <select
                                            className={inputCls(false)}
                                            {...register(`resources.${i}.type`)}
                                        >
                                            {RESOURCE_TYPES.map((t) => (
                                                <option key={t.value} value={t.value}>
                                                    {t.label}
                                                </option>
                                            ))}
                                        </select>
                                    </div>
                                    {showCategory && (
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
                                    )}
                                </div>

                                {/* URL / file area */}
                                <div className="sm:col-span-2">
                                    {isExistingUpload ? (
                                        <>
                                            <label className={labelCls}>File</label>
                                            <ExistingFile row={row} />
                                        </>
                                    ) : row.source === "upload" ? (
                                        <>
                                            <label className={labelCls}>File</label>
                                            <Controller
                                                name={`resources.${i}.file`}
                                                control={control}
                                                render={({ field: { value, onChange } }) => (
                                                    <FilePicker
                                                        file={value}
                                                        error={fileErr}
                                                        onClear={() => onChange(undefined)}
                                                        onPick={(f) => {
                                                            if (
                                                                f.size >
                                                                MAX_FILE_MB * 1024 * 1024
                                                            ) {
                                                                setError(`resources.${i}.file`, {
                                                                    type: "manual",
                                                                    message: `File is too large (max ${MAX_FILE_MB}MB)`,
                                                                });
                                                                return;
                                                            }
                                                            clearErrors(`resources.${i}.file`);
                                                            onChange(f);
                                                            // auto-fill type + title from the file
                                                            setValue(
                                                                `resources.${i}.type`,
                                                                detectResourceType(f),
                                                                { shouldDirty: true }
                                                            );
                                                            if (
                                                                !getValues(`resources.${i}.title`)
                                                            ) {
                                                                setValue(
                                                                    `resources.${i}.title`,
                                                                    f.name.replace(/\.[^.]+$/, ""),
                                                                    { shouldDirty: true }
                                                                );
                                                            }
                                                        }}
                                                    />
                                                )}
                                            />
                                        </>
                                    ) : (
                                        <>
                                            <label className={labelCls}>URL</label>
                                            <input
                                                type="url"
                                                className={inputCls(errors.resources?.[i]?.url)}
                                                placeholder="https://…"
                                                {...register(`resources.${i}.url`)}
                                            />
                                            <FieldError error={errors.resources?.[i]?.url} />
                                        </>
                                    )}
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
                    );
                })}
            </div>
        </div>
    );
}
