"use client";

import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useApp } from "@/context/AppContext";
import { todayISO } from "@/lib/helpers";
import { taskSchema } from "@/lib/schemas";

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

function FieldError({ error }) {
  if (!error) return null;
  return <p className="text-danger" style={{ fontSize: "0.78rem", marginTop: "0.25rem", marginBottom: 0 }}>{error.message}</p>;
}

export default function TaskModal() {
  const { team, taskModalOpen, editingTask, closeTaskModal, saveTask } = useApp();

  const {
    register,
    handleSubmit,
    watch,
    reset,
    formState: { errors, isSubmitting, isDirty },
  } = useForm({
    resolver: zodResolver(taskSchema),
    defaultValues: DEFAULTS,
  });

  const selectedEmployee = watch("employeeName");
  const projectOptions   = team[selectedEmployee] || [];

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

  async function onSubmit(data) {
    await saveTask(data, editingTask?._id ?? null);
  }

  return (
    <>
      <div className="modal fade show d-block" tabIndex="-1">
        <div className="modal-dialog modal-dialog-centered modal-lg">
          <div className="modal-content">
            <form onSubmit={handleSubmit(onSubmit)}>
              <div className="modal-header">
                <h5 className="modal-title">
                  <i className={`bi ${editingTask ? "bi-pencil-fill" : "bi-clipboard-plus-fill"}`}></i>{" "}
                  {editingTask ? "Edit Task" : "Add New Task"}
                </h5>
                <button type="button" className="btn-close" onClick={closeTaskModal}></button>
              </div>

              <div className="modal-body">
                <div className="row g-3">

                  <div className="col-md-6">
                    <label className="form-label">Employee Name <span className="text-danger">*</span></label>
                    <select className={`form-select ${errors.employeeName ? "is-invalid" : ""}`} {...register("employeeName")}>
                      <option value="">Select employee</option>
                      {Object.keys(team).map((name) => (
                        <option key={name} value={name}>{name}</option>
                      ))}
                    </select>
                    <FieldError error={errors.employeeName} />
                  </div>

                  <div className="col-md-6">
                    <label className="form-label">Project</label>
                    <select className="form-select" {...register("projectName")}>
                      <option value="">Select project (optional)</option>
                      {projectOptions.map((p) => (
                        <option key={p} value={p}>{p}</option>
                      ))}
                    </select>
                  </div>

                  <div className="col-12">
                    <label className="form-label">Task Title <span className="text-danger">*</span></label>
                    <input
                      type="text" placeholder="e.g. Update village survey form"
                      className={`form-control ${errors.title ? "is-invalid" : ""}`}
                      {...register("title")}
                    />
                    <FieldError error={errors.title} />
                  </div>

                  <div className="col-12">
                    <label className="form-label">Task Description <span className="text-danger">*</span></label>
                    <textarea
                      rows="3" placeholder="Describe the task in detail..."
                      className={`form-control ${errors.description ? "is-invalid" : ""}`}
                      {...register("description")}
                    />
                    <FieldError error={errors.description} />
                  </div>

                  <div className="col-md-4">
                    <label className="form-label">Priority</label>
                    <select className="form-select" {...register("priority")}>
                      <option value="High">High</option>
                      <option value="Medium">Medium</option>
                      <option value="Low">Low</option>
                    </select>
                  </div>

                  <div className="col-md-4">
                    <label className="form-label">Status</label>
                    <select className="form-select" {...register("status")}>
                      <option value="Pending">Pending</option>
                      <option value="In Progress">In Progress</option>
                      <option value="Completed">Completed</option>
                    </select>
                  </div>

                  <div className="col-md-4"></div>

                  <div className="col-md-6">
                    <label className="form-label">Start Date <span className="text-danger">*</span></label>
                    <input
                      type="date"
                      className={`form-control ${errors.startDate ? "is-invalid" : ""}`}
                      {...register("startDate")}
                    />
                    <FieldError error={errors.startDate} />
                  </div>

                  <div className="col-md-6">
                    <label className="form-label">Deadline <span className="text-danger">*</span></label>
                    <input
                      type="date"
                      className={`form-control ${errors.deadline ? "is-invalid" : ""}`}
                      {...register("deadline")}
                    />
                    <FieldError error={errors.deadline} />
                  </div>

                  <div className="col-md-6">
                    <label className="form-label">Start Time <span className="text-danger">*</span></label>
                    <input
                      type="time"
                      className={`form-control ${errors.startTime ? "is-invalid" : ""}`}
                      {...register("startTime")}
                    />
                    <FieldError error={errors.startTime} />
                  </div>

                  <div className="col-md-6">
                    <label className="form-label">End Time <span className="text-danger">*</span></label>
                    <input
                      type="time"
                      className={`form-control ${errors.endTime ? "is-invalid" : ""}`}
                      {...register("endTime")}
                    />
                    <FieldError error={errors.endTime} />
                  </div>

                </div>
              </div>

              <div className="modal-footer">
                <button type="button" className="btn btn-outline-modern" onClick={closeTaskModal}>Cancel</button>
                <button
                  type="submit" className="btn btn-primary-modern"
                  disabled={isSubmitting || (editingTask && !isDirty)}
                >
                  <i className="bi bi-check2-circle"></i>{" "}
                  {isSubmitting ? "Saving..." : "Save Task"}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
      <div className="modal-backdrop fade show"></div>
    </>
  );
}
