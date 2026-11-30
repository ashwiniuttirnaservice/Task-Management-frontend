import { serverApi } from "@/lib/serverApi";
import { User, Mail, Phone, Briefcase, FolderOpen, CheckCircle2, XCircle } from "lucide-react";

export const metadata = { title: "My Profile — TaskPilot" };

const POSITION_LABELS = {
    intern: "Intern",
    frontend: "Frontend Dev",
    backend: "Backend Dev",
    fullStack: "Full Stack Dev",
};

function InfoRow({ icon: Icon, label, value }) {
    if (!value) return null;
    return (
        <div className="flex items-start gap-3">
            <span className="w-8 h-8 rounded-lg bg-primary-light flex items-center justify-center shrink-0">
                <Icon size={15} className="text-primary" />
            </span>
            <div>
                <p className="text-xs font-semibold text-text-secondary">{label}</p>
                <p className="text-sm text-text-primary mt-0.5">{value}</p>
            </div>
        </div>
    );
}

export default async function ProfilePage() {
    const data = await serverApi.getMyProfile();
    const member = data?.member ?? null;

    if (!member) {
        return (
            <div className="flex items-center justify-center py-20 text-sm text-text-muted">
                Could not load profile. Please refresh.
            </div>
        );
    }

    const projects = member.projects ?? [];

    return (
        <div className="max-w-2xl space-y-6">
            <div>
                <h1 className="text-2xl font-bold text-text-primary font-display">My Profile</h1>
                <p className="text-sm text-text-muted mt-1">
                    Your account details and project assignments.
                </p>
            </div>

            {/* Profile card */}
            <div className="bg-surface border border-border rounded-2xl shadow-sm p-6">
                {/* Avatar + name row */}
                <div className="flex items-center gap-4 mb-6 pb-6 border-b border-border">
                    <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-primary to-violet-600 flex items-center justify-center text-white text-2xl font-bold shadow-[0_4px_12px_rgba(79,70,229,.35)] shrink-0">
                        {member.name?.charAt(0)?.toUpperCase() ?? "?"}
                    </div>
                    <div>
                        <h2 className="text-xl font-bold text-text-primary">{member.name}</h2>
                        <div className="flex items-center gap-2 mt-1">
                            <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-primary-light text-primary border border-primary/20">
                                {POSITION_LABELS[member.position] ?? member.position}
                            </span>
                            <span
                                className={`flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full ${member.isActive ? "bg-teal-light text-teal" : "bg-danger-light text-danger"}`}
                            >
                                {member.isActive ? (
                                    <CheckCircle2 size={12} />
                                ) : (
                                    <XCircle size={12} />
                                )}
                                {member.isActive ? "Active" : "Inactive"}
                            </span>
                        </div>
                    </div>
                </div>

                {/* Contact info */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <InfoRow icon={Mail} label="Working Email" value={member.workingEmail} />
                    <InfoRow icon={Mail} label="Personal Email" value={member.personalEmail} />
                    <InfoRow icon={Phone} label="Contact Number" value={member.contactNumber} />
                    <InfoRow icon={Phone} label="Alternate" value={member.alternateNumber} />
                    <InfoRow
                        icon={Briefcase}
                        label="Role"
                        value={member.role?.charAt(0).toUpperCase() + member.role?.slice(1)}
                    />
                    <InfoRow
                        icon={User}
                        label="Position"
                        value={POSITION_LABELS[member.position] ?? member.position}
                    />
                </div>
            </div>

            {/* Projects */}
            <div className="bg-surface border border-border rounded-2xl shadow-sm p-6">
                <div className="flex items-center gap-2 mb-4">
                    <FolderOpen size={16} className="text-primary" />
                    <h3 className="text-sm font-semibold text-text-primary">Assigned Projects</h3>
                    <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-primary-light text-primary">
                        {projects.length}
                    </span>
                </div>

                {projects.length === 0 ? (
                    <p className="text-sm text-text-muted">No projects assigned yet.</p>
                ) : (
                    <div className="flex flex-wrap gap-2">
                        {projects.map((p) => (
                            <span
                                key={p._id}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-sm font-medium bg-primary-light text-primary border border-primary/20"
                            >
                                <FolderOpen size={13} />
                                {p.name}
                            </span>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}
