"use client";

import { useState, useEffect, useMemo } from "react";
import { useApp } from "@/context/AppContext";

const NEW_VALUE = "__new__";

export default function TeamModal() {
  const { teamModalOpen, editingMember, teamList, closeTeamModal, saveTeamMember } = useApp();
  const [nameChoice, setNameChoice] = useState(NEW_VALUE);
  const [name, setName] = useState("");
  const [projects, setProjects] = useState([]);
  const [projectChoice, setProjectChoice] = useState("");
  const [projectInput, setProjectInput] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const existingNames = useMemo(
    () => teamList.map((m) => m.name).filter((n) => n !== editingMember?.name).sort(),
    [teamList, editingMember]
  );

  const existingProjects = useMemo(() => {
    const all = teamList.flatMap((m) => m.projects);
    return Array.from(new Set(all)).sort();
  }, [teamList]);

  useEffect(() => {
    if (teamModalOpen) {
      setNameChoice(NEW_VALUE);
      setName(editingMember ? editingMember.name : "");
      setProjects(editingMember ? [...editingMember.projects] : []);
      setProjectChoice("");
      setProjectInput("");
    }
  }, [teamModalOpen, editingMember]);

  if (!teamModalOpen) return null;

  function handleNameChoice(value) {
    setNameChoice(value);
    setName(value === NEW_VALUE ? "" : value);
  }

  function addProject(value) {
    const trimmed = value.trim();
    if (!trimmed || projects.includes(trimmed)) return;
    setProjects((p) => [...p, trimmed]);
  }

  function removeProject(value) {
    setProjects((p) => p.filter((proj) => proj !== value));
  }

  function handleProjectPick(value) {
    setProjectChoice(value);
    if (value && value !== NEW_VALUE) {
      addProject(value);
      setProjectChoice("");
    }
  }

  function handleAddNewProject() {
    addProject(projectInput);
    setProjectInput("");
  }

  function handleProjectInputKeyDown(e) {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      handleAddNewProject();
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    await saveTeamMember({ name, projects }, editingMember ? editingMember._id : null);
    setSubmitting(false);
  }

  const availableProjects = existingProjects.filter((p) => !projects.includes(p));

  return (
    <>
      <div className="modal fade show d-block" tabIndex="-1">
        <div className="modal-dialog modal-dialog-centered">
          <div className="modal-content">
            <form onSubmit={handleSubmit}>
              <div className="modal-header">
                <h5 className="modal-title">
                  <i className={`bi ${editingMember ? "bi-pencil-fill" : "bi-person-plus-fill"}`}></i>{" "}
                  {editingMember ? "Edit Team Member" : "Add Team Member"}
                </h5>
                <button type="button" className="btn-close" onClick={closeTeamModal}></button>
              </div>

              <div className="modal-body">
                <div className="row g-3">
                  <div className="col-12">
                    <label className="form-label">Employee Name</label>
                    <select
                      className="form-select"
                      value={nameChoice}
                      onChange={(e) => handleNameChoice(e.target.value)}
                    >
                      <option value={NEW_VALUE}>+ Add New Employee</option>
                      {existingNames.map((n) => (
                        <option key={n} value={n}>{n}</option>
                      ))}
                    </select>
                    {nameChoice === NEW_VALUE && (
                      <input
                        type="text" className="form-control mt-2" required
                        placeholder="e.g. Priya Sharma"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                      />
                    )}
                  </div>

                  <div className="col-12">
                    <label className="form-label">Assigned Projects</label>
                    <select
                      className="form-select"
                      value={projectChoice}
                      onChange={(e) => handleProjectPick(e.target.value)}
                    >
                      <option value="">Select existing project…</option>
                      {availableProjects.map((p) => (
                        <option key={p} value={p}>{p}</option>
                      ))}
                    </select>

                    <div className="input-group mt-2">
                      <input
                        type="text" className="form-control"
                        placeholder="Or type a new project name and press Enter"
                        value={projectInput}
                        onChange={(e) => setProjectInput(e.target.value)}
                        onKeyDown={handleProjectInputKeyDown}
                      />
                      <button type="button" className="btn btn-outline-modern" onClick={handleAddNewProject}>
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
                  </div>
                </div>
              </div>

              <div className="modal-footer">
                <button type="button" className="btn btn-outline-modern" onClick={closeTeamModal}>Cancel</button>
                <button type="submit" className="btn btn-primary-modern" disabled={submitting}>
                  <i className="bi bi-check2-circle"></i> {submitting ? "Saving..." : "Save Member"}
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
