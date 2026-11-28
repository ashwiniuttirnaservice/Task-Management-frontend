"use client";

import { useEffect, useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useUI }   from "@/context/UIContext";
import { createTask, updateTask } from "@/actions/taskActions";
import { todayISO } from "@/lib/helpers";
import { taskSchema } from "@/lib/schemas";
import { Pencil, ClipboardPlus, X, CheckCircle } from "lucide-react";

const DEFAULTS = {
  employeeName: "",
  projectName:  "",
  title:        "",
  description:  "",
  priority:     "Medium",
  status:       "Pending",
  startDate:    todayISO(),
  deadline:     "",
  startTime:    "",
  endTime:      "",
};

const inputCls = (err) =>
  `w-full rounded-xl border ${err ? "border-danger" : "border-border"} bg-surface text-text-primary text-sm px-3 py-2.5 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all placeholder:text-text-muted`;

const labelCls = "block text-xs font-semibold text-text-secondary mb-1.5";

function FieldError({ error }) {
  if (!error) return null;
  return <p className="text-xs text-danger mt-1">{error.message}</p>;
}

export default function TaskModal() {
  const { taskModalOpen, editingTask, closeTaskModal, teamForModal = {}, showToast } = useUI();
  const [serverError, setServerError] = useState(null);
  const [isPending, startTransition]  = useTransition();

  const { register, handleSubmit, watch, reset, formState: { errors, isDirty } } = useForm({
    resolver: zodResolver(taskSchema),
    defaultValues: DEFAULTS,
  });

  const selectedEmployee = watch("employeeName");
  const projectOptions   = teamForModal[selectedEmployee] || [];

  useEffect(() => {
    if (!taskModalOpen) return;
    if (editingTask) {
      reset({
        employeeName: editingTask.employeeName,
        projectName:  editingTask.projectName  || "",
        title:        editingTask.title,
        description:  editingTask.description,
        priority:     editingTask.priority,
        status:       editingTask.status,
        startDate:    editingTask.startDate,
        deadline:     editingTask.deadline,
        startTime:    editingTask.startTime || "",
        endTime:      editingTask.endTime   || "",
      });
    } else {
      reset({ ...DEFAULTS, startDate: todayISO() });
    }
  }, [taskModalOpen, editingTask, reset]);

  if (!taskModalOpen) return null;

  function onSubmit(data) {
    setServerError(null);
    startTransition(async () => {
      const result = editingTask
        ? await updateTask(editingTask._id, data)
        : await createTask(data);
      if (result.error) setServerError(result.error);
      else { showToast?.(editingTask ? "Task updated." : "Task created."); closeTaskModal(); }
    });
  }

  return (
    <>
      <div className="fixed inset-0 bg-black/50 z-[1040]" onClick={closeTaskModal} />

      <div className="fixed inset-0 z-[1050] flex items-center justify-center p-4">
        <div className="bg-surface rounded-2xl shadow-lg w-full max-w-2xl border border-border max-h-[90vh] flex flex-col">
          <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col min-h-0">

            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-border shrink-0">
              <h2 className="font-semibold text-text-primary flex items-center gap-2">
                {editingTask ? <Pencil size={15} className="text-primary" /> : <ClipboardPlus size={15} className="text-primary" />}
                {editingTask ? "Edit Task" : "Add New Task"}
              </h2>
              <button type="button" onClick={closeTaskModal} className="w-7 h-7 rounded-lg flex items-center justify-center text-text-muted hover:text-text-primary hover:bg-border transition-colors">
                <X size={14} />
              </button>
            </div>

            {/* Body */}
            <div className="overflow-y-auto px-6 py-5 flex-1">
              {serverError && (
                <div className="mb-4 px-4 py-3 rounded-xl bg-danger-light border border-danger/20 text-danger text-sm">{serverError}</div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">

                <div>
                  <label className={labelCls}>Employee Name <span className="text-danger">*</span></label>
                  <select className={inputCls(errors.employeeName)} {...register("employeeName")}>
                    <option value="">Select employee</option>
                    {Object.keys(teamForModal).map((name) => (
                      <option key={name} value={name}>{name}</option>
                    ))}
                  </select>
                  <FieldError error={errors.employeeName} />
                </div>

                <div>
                  <label className={labelCls}>Project</label>
                  <select className={inputCls(false)} {...register("projectName")}>
                    <option value="">Select project (optional)</option>
                    {projectOptions.map((p) => <option key={p} value={p}>{p}</option>)}
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className={labelCls}>Task Title <span className="text-danger">*</span></label>
                  <input type="text" placeholder="e.g. Update village survey form" className={inputCls(errors.title)} {...register("title")} />
                  <FieldError error={errors.title} />
                </div>

                <div className="sm:col-span-2">
                  <label className={labelCls}>Task Description <span className="text-danger">*</span></label>
                  <textarea rows={3} placeholder="Describe the task in detail..." className={inputCls(errors.description)} {...register("description")} />
                  <FieldError error={errors.description} />
                </div>

                <div>
                  <label className={labelCls}>Priority</label>
                  <select className={inputCls(false)} {...register("priority")}>
                    <option value="High">High</option>
                    <option value="Medium">Medium</option>
                    <option value="Low">Low</option>
                  </select>
                </div>

                <div>
                  <label className={labelCls}>Status</label>
                  <select className={inputCls(false)} {...register("status")}>
                    <option value="Pending">Pending</option>
                    <option value="In Progress">In Progress</option>
                    <option value="Completed">Completed</option>
                  </select>
                </div>

                <div>
                  <label className={labelCls}>Start Date <span className="text-danger">*</span></label>
                  <input type="date" className={inputCls(errors.startDate)} {...register("startDate")} />
                  <FieldError error={errors.startDate} />
                </div>

                <div>
                  <label className={labelCls}>Deadline <span className="text-danger">*</span></label>
                  <input type="date" className={inputCls(errors.deadline)} {...register("deadline")} />
                  <FieldError error={errors.deadline} />
                </div>

                <div>
                  <label className={labelCls}>Start Time <span className="text-danger">*</span></label>
                  <input type="time" className={inputCls(errors.startTime)} {...register("startTime")} />
                  <FieldError error={errors.startTime} />
                </div>

                <div>
                  <label className={labelCls}>End Time <span className="text-danger">*</span></label>
                  <input type="time" className={inputCls(errors.endTime)} {...register("endTime")} />
                  <FieldError error={errors.endTime} />
                </div>

              </div>
            </div>

            {/* Footer */}
            <div className="flex items-center justify-end gap-2 px-6 py-4 border-t border-border shrink-0">
              <button type="button" onClick={closeTaskModal} className="px-4 py-2 rounded-xl border border-border bg-surface text-text-secondary text-sm font-semibold hover:bg-border transition-colors">
                Cancel
              </button>
              <button
                type="submit"
                disabled={isPending || (!!editingTask && !isDirty)}
                className="flex items-center gap-2 px-5 py-2 rounded-xl bg-gradient-to-r from-primary to-primary-dark text-white text-sm font-semibold shadow-[0_4px_12px_rgba(79,70,229,.3)] hover:-translate-y-px hover:shadow-[0_8px_18px_rgba(79,70,229,.4)] disabled:opacity-60 disabled:cursor-not-allowed transition-all"
              >
                {isPending && <span className="w-3.5 h-3.5 border-2 border-white/40 border-t-white rounded-full animate-spin" />}
                {!isPending && <CheckCircle size={15} />}
                {isPending ? "Saving…" : "Save Task"}
              </button>
            </div>

          </form>
        </div>
      </div>
    </>
  );
}
