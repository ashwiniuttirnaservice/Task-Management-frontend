"use client";

import { useEffect, useState, useMemo } from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useApp } from "@/context/AppContext";
import { memberSchema } from "@/lib/schemas";

const NEW_VALUE       = "__new__";
const ROLE_OPTIONS    = ["employee", "admin"];
const POSITION_OPTIONS= ["intern", "frontend", "backend", "fullStack"];
const POSITION_LABELS = { intern: "Intern", frontend: "Frontend", backend: "Backend", fullStack: "Full Stack" };

function FieldError({ error }) {
  if (!error) return null;
  return <p className="text-danger" style={{ fontSize: "0.78rem", marginTop: "0.25rem", marginBottom: 0 }}>{error.message}</p>;
}

export default function TeamModal() {
  const { teamModalOpen, editingMember, teamList, closeTeamModal, saveTeamMember } = useApp();

  // nameChoice drives the name dropdown — not a form field itself
  const [nameChoice,    setNameChoice]    = useState(NEW_VALUE);
  const [projectInput,  setProjectInput]  = useState("");
  const [projectChoice, setProjectChoice] = useState("");

  const {
    register,
    handleSubmit,
    control,
    watch,
    setValue,
    reset,
    formState: { errors, isSubmitting, isDirty },
  } = useForm({
    resolver: zodResolver(memberSchema),
    defaultValues: {
      name: "", workingEmail: "", personalEmail: "",
      contactNumber: "", alternateNumber: "",
      role: "employee", position: "intern", projects: [], isActive: true,
    },
  });

  const projects = watch("projects");

  const existingNames = useMemo(
    () => teamList.map((m) => m.name).filter((n) => n !== editingMember?.name).sort(),
    [teamList, editingMember]
  );

  const existingProjects = useMemo(() => {
    const all = teamList.flatMap((m) => m.projects);
    return Array.from(new Set(all)).sort();
  }, [teamList]);

  useEffect(() => {
    if (!teamModalOpen) return;
    setNameChoice(NEW_VALUE);
    setProjectInput("");
    setProjectChoice("");
    reset({
      name:            editingMember?.name            ?? "",
      workingEmail:    editingMember?.workingEmail    ?? "",
      personalEmail:   editingMember?.personalEmail   ?? "",
      contactNumber:   editingMember?.contactNumber   ?? "",
      alternateNumber: editingMember?.alternateNumber ?? "",
      role:            editingMember?.role            ?? "employee",
      position:        editingMember?.position        ?? "intern",
      projects:        editingMember ? [...editingMember.projects] : [],
      isActive:        editingMember?.isActive        ?? true,
    });
  }, [teamModalOpen, editingMember, reset]);

  if (!teamModalOpen) return null;

  function handleNameChoice(value) {
    setNameChoice(value);
    setValue("name", value === NEW_VALUE ? "" : value, { shouldDirty: true });
  }

  function addProject(value) {
    const trimmed = value.trim();
    if (!trimmed || projects.includes(trimmed)) return;
    setValue("projects", [...projects, trimmed], { shouldDirty: true });
  }

  function removeProject(value) {
    setValue("projects", projects.filter((p) => p !== value), { shouldDirty: true });
  }

  function handleProjectPick(value) {
    setProjectChoice(value);
    if (value && value !== NEW_VALUE) { addProject(value); setProjectChoice(""); }
  }

  function handleProjectKeyDown(e) {
    if (e.key === "Enter" || e.key === ",") { e.preventDefault(); addProject(projectInput); setProjectInput(""); }
  }

  async function onSubmit(data) {
    await saveTeamMember(data, editingMember?._id ?? null);
  }

  const availableProjects = existingProjects.filter((p) => !projects.includes(p));

  return (
    <>
      <div className="modal fade show d-block" tabIndex="-1">
        <div className="modal-dialog modal-dialog-centered modal-lg">
          <div className="modal-content">
            <form onSubmit={handleSubmit(onSubmit)}>
              <div className="modal-header">
                <h5 className="modal-title">
                  <i className={`bi ${editingMember ? "bi-pencil-fill" : "bi-person-plus-fill"}`}></i>{" "}
                  {editingMember ? "Edit Team Member" : "Add Team Member"}
                </h5>
                <button type="button" className="btn-close" onClick={closeTeamModal}></button>
              </div>

              <div className="modal-body">
                <div className="row g-3">

                  {/* Name */}
                  <div className="col-12">
                    <label className="form-label">Employee Name <span className="text-danger">*</span></label>
                    <select
                      className="form-select"
                      value={nameChoice}
                      onChange={(e) => handleNameChoice(e.target.value)}
                    >
                      <option value={NEW_VALUE}>+ Add New Employee</option>
                      {existingNames.map((n) => <option key={n} value={n}>{n}</option>)}
                    </select>
                    {nameChoice === NEW_VALUE && (
                      <input
                        type="text"
                        placeholder="e.g. Priya Sharma"
                        className={`form-control mt-2 ${errors.name ? "is-invalid" : ""}`}
                        {...register("name")}
                      />
                    )}
                    <FieldError error={errors.name} />
                  </div>

                  {/* Active status — only relevant on edit */}
                  {editingMember && (
                    <div className="col-12 d-flex align-items-center gap-2">
                      <input type="checkbox" className="form-check-input" id="isActive" {...register("isActive")} />
                      <label className="form-check-label" htmlFor="isActive">Active member</label>
                      <span className="text-muted-sm ms-1">(uncheck to mark as inactive)</span>
                    </div>
                  )}

                  {/* Role + Position */}
                  <div className="col-sm-6">
                    <label className="form-label">Role <span className="text-danger">*</span></label>
                    <select className="form-select" {...register("role")}>
                      {ROLE_OPTIONS.map((r) => (
                        <option key={r} value={r}>{r.charAt(0).toUpperCase() + r.slice(1)}</option>
                      ))}
                    </select>
                  </div>

                  <div className="col-sm-6">
                    <label className="form-label">Position <span className="text-danger">*</span></label>
                    <select className="form-select" {...register("position")}>
                      {POSITION_OPTIONS.map((p) => (
                        <option key={p} value={p}>{POSITION_LABELS[p]}</option>
                      ))}
                    </select>
                  </div>

                  {/* Working Email */}
                  <div className="col-sm-6">
                    <label className="form-label">Working Email</label>
                    <input
                      type="email" placeholder="e.g. priya@uttirna.in"
                      className={`form-control ${errors.workingEmail ? "is-invalid" : ""}`}
                      {...register("workingEmail")}
                    />
                    <FieldError error={errors.workingEmail} />
                  </div>

                  {/* Personal Email */}
                  <div className="col-sm-6">
                    <label className="form-label">Personal Email</label>
                    <input
                      type="email" placeholder="e.g. priya@gmail.com"
                      className={`form-control ${errors.personalEmail ? "is-invalid" : ""}`}
                      {...register("personalEmail")}
                    />
                    <FieldError error={errors.personalEmail} />
                  </div>

                  {/* Contact + Alternate */}
                  <div className="col-sm-6">
                    <label className="form-label">Contact Number</label>
                    <input
                      type="tel" placeholder="e.g. +91 98765 43210"
                      className={`form-control ${errors.contactNumber ? "is-invalid" : ""}`}
                      {...register("contactNumber")}
                    />
                    <FieldError error={errors.contactNumber} />
                  </div>

                  <div className="col-sm-6">
                    <label className="form-label">Alternate Number</label>
                    <input
                      type="tel" placeholder="e.g. +91 98765 43210"
                      className={`form-control ${errors.alternateNumber ? "is-invalid" : ""}`}
                      {...register("alternateNumber")}
                    />
                    <FieldError error={errors.alternateNumber} />
                  </div>

                  {/* Projects — custom tag input, managed via Controller */}
                  <div className="col-12">
                    <label className="form-label">Assigned Projects</label>
                    <Controller
                      name="projects"
                      control={control}
                      render={() => (
                        <>
                          <select
                            className="form-select"
                            value={projectChoice}
                            onChange={(e) => handleProjectPick(e.target.value)}
                          >
                            <option value="">Select existing project…</option>
                            {availableProjects.map((p) => <option key={p} value={p}>{p}</option>)}
                          </select>

                          <div className="input-group mt-2">
                            <input
                              type="text" className="form-control"
                              placeholder="Or type a new project name and press Enter"
                              value={projectInput}
                              onChange={(e) => setProjectInput(e.target.value)}
                              onKeyDown={handleProjectKeyDown}
                            />
                            <button type="button" className="btn btn-outline-modern"
                              onClick={() => { addProject(projectInput); setProjectInput(""); }}>
                              Add
                            </button>
                          </div>

                          <div className="tmc-projects mt-2">
                            {projects.map((p) => (
                              <span key={p} className="tag-removable">
                                {p}
                                <button type="button" aria-label={`Remove ${p}`} onClick={() => removeProject(p)}>
                                  <i className="bi bi-x"></i>
                                </button>
                              </span>
                            ))}
                            {!projects.length && <span className="text-muted-sm">No projects added yet.</span>}
                          </div>
                        </>
                      )}
                    />
                  </div>

                </div>
              </div>

              <div className="modal-footer">
                <button type="button" className="btn btn-outline-modern" onClick={closeTeamModal}>Cancel</button>
                <button
                  type="submit" className="btn btn-primary-modern"
                  disabled={isSubmitting || (editingMember && !isDirty)}
                >
                  <i className="bi bi-check2-circle"></i>{" "}
                  {isSubmitting ? "Saving..." : "Save Member"}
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
