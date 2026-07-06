"use client";

import { useState, useEffect } from "react";
import { useApp } from "@/context/AppContext";
import { todayISO } from "@/lib/helpers";

const EMPTY_FORM = {
  employeeName: "",
  projectName: "",
  title: "",
  description: "",
  priority: "Medium",
  status: "Pending",
  startDate: todayISO(),
  deadline: "",
  startTime: "",
  endTime: ""
};

export default function TaskModal() {
  const { team, taskModalOpen, editingTask, closeTaskModal, saveTask } = useApp();
  const [form, setForm] = useState(EMPTY_FORM);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (taskModalOpen) {
      if (editingTask) {
        setForm({
          employeeName: editingTask.employeeName,
          projectName: editingTask.projectName || "",
          title: editingTask.title,
          description: editingTask.description,
          priority: editingTask.priority,
          status: editingTask.status,
          startDate: editingTask.startDate,
          deadline: editingTask.deadline,
          startTime: editingTask.startTime || "",
          endTime: editingTask.endTime || ""
        });
      } else {
        setForm({ ...EMPTY_FORM, startDate: todayISO() });
      }
    }
  }, [taskModalOpen, editingTask]);

  if (!taskModalOpen) return null;

  const projectOptions = team[form.employeeName] || [];

  function update(field, value) {
    setForm((f) => {
      const next = { ...f, [field]: value };
      if (field === "employeeName") next.projectName = ""; // reset dependent dropdown
      return next;
    });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    await saveTask(form, editingTask ? editingTask._id : null);
    setSubmitting(false);
  }

  return (
    <>
      <div className="modal fade show d-block" tabIndex="-1">
        <div className="modal-dialog modal-dialog-centered modal-lg">
          <div className="modal-content">
            <form onSubmit={handleSubmit}>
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
                    <label className="form-label">Employee Name</label>
                    <select
                      className="form-select"
                      required
                      value={form.employeeName}
                      onChange={(e) => update("employeeName", e.target.value)}
                    >
                      <option value="" disabled>Select employee</option>
                      {Object.keys(team).map((name) => (
                        <option key={name} value={name}>{name}</option>
                      ))}
                    </select>
                  </div>

                  <div className="col-md-6">
                    <label className="form-label">Project</label>
                    <select
                      className="form-select"
                      value={form.projectName}
                      onChange={(e) => update("projectName", e.target.value)}
                    >
                      <option value="">Select project (optional)</option>
                      {projectOptions.map((p) => (
                        <option key={p} value={p}>{p}</option>
                      ))}
                    </select>
                  </div>

                  <div className="col-12">
                    <label className="form-label">Task Title</label>
                    <input
                      type="text" className="form-control" required
                      placeholder="e.g. Update village survey form"
                      value={form.title}
                      onChange={(e) => update("title", e.target.value)}
                    />
                  </div>

                  <div className="col-12">
                    <label className="form-label">Task Description</label>
                    <textarea
                      className="form-control" rows="3" required
                      placeholder="Describe the task in detail..."
                      value={form.description}
                      onChange={(e) => update("description", e.target.value)}
                    ></textarea>
                  </div>

                  <div className="col-md-4">
                    <label className="form-label">Priority</label>
                    <select className="form-select" required value={form.priority} onChange={(e) => update("priority", e.target.value)}>
                      <option value="High">High</option>
                      <option value="Medium">Medium</option>
                      <option value="Low">Low</option>
                    </select>
                  </div>

                  <div className="col-md-4">
                    <label className="form-label">Status</label>
                    <select className="form-select" required value={form.status} onChange={(e) => update("status", e.target.value)}>
                      <option value="Pending">Pending</option>
                      <option value="In Progress">In Progress</option>
                      <option value="Completed">Completed</option>
                    </select>
                  </div>

                  <div className="col-md-4"></div>

                  <div className="col-md-6">
                    <label className="form-label">Start Date</label>
                    <input
                      type="date" className="form-control" required
                      value={form.startDate}
                      onChange={(e) => update("startDate", e.target.value)}
                    />
                  </div>

                  <div className="col-md-6">
                    <label className="form-label">Deadline</label>
                    <input
                      type="date" className="form-control" required
                      value={form.deadline}
                      onChange={(e) => update("deadline", e.target.value)}
                    />
                  </div>

                  <div className="col-md-6">
                    <label className="form-label">Start Time</label>
                    <input
                      type="time" className="form-control" required
                      value={form.startTime}
                      onChange={(e) => update("startTime", e.target.value)}
                    />
                  </div>

                  <div className="col-md-6">
                    <label className="form-label">End Time</label>
                    <input
                      type="time" className="form-control" required
                      value={form.endTime}
                      onChange={(e) => update("endTime", e.target.value)}
                    />
                  </div>
                </div>
              </div>

              <div className="modal-footer">
                <button type="button" className="btn btn-outline-modern" onClick={closeTaskModal}>Cancel</button>
                <button type="submit" className="btn btn-primary-modern" disabled={submitting}>
                  <i className="bi bi-check2-circle"></i> {submitting ? "Saving..." : "Save Task"}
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
