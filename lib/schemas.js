import { z } from "zod";

const dateStr = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Required (YYYY-MM-DD)");
const timeStr = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Required (HH:MM)");

export const taskSchema = z
  .object({
    employeeName: z.string().min(1, "Select an employee"),
    title:        z.string().trim().min(1, "Task title is required"),
    description:  z.string().trim().min(1, "Description is required"),
    projectName:  z.string().optional().default(""),
    priority:     z.enum(["High", "Medium", "Low"]),
    status:       z.enum(["Pending", "In Progress", "Completed"]),
    startDate:    dateStr,
    deadline:     dateStr,
    startTime:    timeStr,
    endTime:      timeStr,
  })
  .refine((v) => v.deadline >= v.startDate, {
    message: "Deadline cannot be before start date",
    path:    ["deadline"],
  })
  .refine((v) => !(v.startDate === v.deadline && v.endTime <= v.startTime), {
    message: "End time must be after start time",
    path:    ["endTime"],
  });

const phoneStr = z
  .string()
  .trim()
  .regex(/^\+?[\d\s\-().]{7,15}$/, "Enter a valid phone number")
  .or(z.literal(""))
  .optional()
  .default("");

export const memberSchema = z.object({
  name:            z.string().trim().min(1, "Employee name is required"),
  workingEmail:    z.string().email("Enter a valid working email").or(z.literal("")).optional(),
  personalEmail:   z.string().email("Enter a valid personal email").or(z.literal("")).optional(),
  contactNumber:   phoneStr,
  alternateNumber: phoneStr,
  role:            z.enum(["employee", "admin"]),
  position:        z.enum(["intern", "frontend", "backend", "fullStack"]),
  projects:        z.array(z.string()).default([]),
  isActive:        z.boolean().default(true),
});
