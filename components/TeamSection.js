"use client";

import { useApp } from "@/context/AppContext";
import { initials } from "@/lib/helpers";
import { confirmDelete } from "@/lib/confirm";

export default function TeamSection() {
  const { teamList, tasks, openAddMemberModal, openEditMemberModal, removeTeamMember } = useApp();

  async function handleDelete(member) {
    const confirmed = await confirmDelete({
      title: "Delete this team member?",
      text: `"${member.name}" will be removed from the roster.`
    });
    if (confirmed) await removeTeamMember(member._id);
  }

  return (
    <section className="page-section active">
      <div className="panel">
        <div className="panel-header filters-header">
          <div>
            <h2>Team Members &amp; Assigned Projects</h2>
            <span className="panel-hint">Reference list used across the dashboard</span>
          </div>
          <button className="btn btn-primary-modern" onClick={openAddMemberModal}>
            <i className="bi bi-person-plus-fill"></i> Add Member
          </button>
        </div>
        <div className="row g-3">
          {teamList.map((member) => {
            const empTasks = tasks.filter((t) => t.employeeName === member.name);
            return (
              <div className="col-sm-6 col-lg-4" key={member._id}>
                <div className="team-member-card">
                  <div className="tmc-head">
                    <div className="tmc-avatar">{initials(member.name)}</div>
                    <div>
                      <div className="tmc-name">{member.name}</div>
                      <div className="tmc-count">{empTasks.length} task{empTasks.length !== 1 ? "s" : ""} assigned</div>
                    </div>
                    <div className="tmc-actions">
                      <button className="action-btn edit" title="Edit member" onClick={() => openEditMemberModal(member)}>
                        <i className="bi bi-pencil-fill"></i>
                      </button>
                      <button className="action-btn delete" title="Delete member" onClick={() => handleDelete(member)}>
                        <i className="bi bi-trash3-fill"></i>
                      </button>
                    </div>
                  </div>
                  <div className="tmc-projects">
                    {member.projects.map((p) => <span key={p}>{p}</span>)}
                    {!member.projects.length && <span className="text-muted-sm">No projects assigned</span>}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {!teamList.length && (
          <div className="empty-state">
            <i className="bi bi-people"></i>
            <p>No team members yet. Add one to get started.</p>
          </div>
        )}
      </div>
    </section>
  );
}
