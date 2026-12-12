// frontend/lib/schemas.js  (replace the whole file — keep it ONCE)
import { z } from "zod";

const dateStr = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Required (YYYY-MM-DD)");
// times are required: the backend Task model rejects empty start/end time
const timeStr = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Required (HH:MM)");

const optStr = z.preprocess((v) => v ?? "", z.string().trim());

/* ---- shared resource (attachment) schema: used by tasks AND projects ----
   Defined BEFORE taskSchema/projectSchema because they use it at load time. */
const resourceSchema = z
    .object({
        _id: optStr,
        title: optStr,
        type: z.preprocess(
            (v) => v ?? "other",
            z.enum([
                "repository",
                "document",
                "deployment",
                "design",
                "reference",
                "image",
                "pdf",
                "video",
                "excel",
                "link",
                "other",
            ])
        ),
        category: optStr,
        source: z.preprocess((v) => v ?? "link", z.enum(["link", "upload"])),
        url: z.preprocess(
            (v) => v ?? "",
            z.string().trim().url("Enter a valid URL").or(z.literal(""))
        ),
        description: optStr,
        // metadata of files that are already uploaded
        fileName: optStr,
        mimeType: optStr,
        size: z.preprocess((v) => (typeof v === "number" && !Number.isNaN(v) ? v : 0), z.number()),
        // a NEW file picked in the browser (never sent as JSON)
        file: z.any().optional(),
    })
    .superRefine((v, ctx) => {
        if (v.source === "upload" && !v.file && !v.url) {
            ctx.addIssue({
                code: "custom",
                path: ["file"],
                message: "Choose a file to upload",
            });
        }
    });

export const taskSchema = z
    .object({
        assignedMembers: z
            .array(z.string().regex(/^[a-f\d]{24}$/i, "Invalid member"))
            .min(1, "Select at least one member"),
        title: z.string().trim().min(1, "Task title is required"),
        description: z.string().trim().min(1, "Description is required"),
        projectName: z.string().optional().default(""),
        projectId: z.string().optional().nullable(),
        moduleId: z.string().optional().nullable(),
        priority: z.enum(["High", "Medium", "Low"]),
        status: z.enum(["Pending", "In Progress", "Completed"]),
        startDate: dateStr,
        deadline: dateStr,
        startTime: timeStr,
        endTime: timeStr,
        resources: z.array(resourceSchema).default([]),
    })
    .refine((v) => v.deadline >= v.startDate, {
        message: "Deadline cannot be before start date",
        path: ["deadline"],
    })
    .refine((v) => !(v.startDate === v.deadline && v.endTime <= v.startTime), {
        message: "End time must be after start time",
        path: ["endTime"],
    });

const phoneStr = z
    .string()
    .trim()
    .regex(/^\+?[\d\s\-().]{7,15}$/, "Enter a valid phone number")
    .or(z.literal(""))
    .optional()
    .default("");

export const projectSchema = z.object({
    name: z.string().trim().min(1, "Project name is required"),
    description: optStr,
    status: z.preprocess(
        (v) => v ?? "planning",
        z.enum(["planning", "active", "onHold", "completed"])
    ),
    startDate: optStr,
    endDate: optStr,
    resources: z.array(resourceSchema).default([]),
    members: z.array(z.string().regex(/^[a-f\d]{24}$/i)).default([]),
});

export const memberSchema = z.object({
    name: z.string().trim().min(1, "Employee name is required"),
    workingEmail: z.string().email("Enter a valid working email").or(z.literal("")).optional(),
    personalEmail: z.string().email("Enter a valid personal email").or(z.literal("")).optional(),
    contactNumber: phoneStr,
    alternateNumber: phoneStr,
    role: z.enum(["employee", "admin"]),
    position: z.enum(["intern", "frontend", "backend", "fullStack"]),
    projects: z.array(z.string().regex(/^[a-f\d]{24}$/i)).default([]),
    isActive: z.boolean().default(true),
    password: z
        .string()
        .min(6, "Password must be at least 6 characters")
        .or(z.literal(""))
        .optional(),
});
