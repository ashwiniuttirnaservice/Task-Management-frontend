import { serverApi } from "@/lib/serverApi";
import {
    User,
    Mail,
    Phone,
    Briefcase,
    FolderOpen,
    CheckCircle2,
    XCircle,
    ShieldCheck,
    Smartphone,
} from "lucide-react";

export const metadata = { title: "My Profile — Uttirna-TaskPilot" };

const POSITION_LABELS = {
    intern: "Intern",
    frontend: "Frontend Dev",
    backend: "Backend Dev",
    fullStack: "Full Stack Dev",
};

// Inline hex so colours never depend on Tailwind tokens.
const POSITION_THEME = {
    intern: { a: "#d97706", b: "#fbbf24" },
    frontend: { a: "#4f46e5", b: "#8b5cf6" },
    backend: { a: "#0d9488", b: "#34d399" },
    fullStack: { a: "#db2777", b: "#fb7185" },
};
const DEFAULT_THEME = { a: "#2563eb", b: "#60a5fa" };

function InfoRow({ icon: Icon, label, value, a, b }) {
    if (!value) return null;
    return (
        <div className="flex items-center gap-3 rounded-xl border border-border bg-surface p-3 hover:shadow-sm transition-shadow min-w-0">
            <span
                className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 text-white"
                style={{ background: `linear-gradient(135deg, ${a}, ${b})` }}
            >
                <Icon size={16} />
            </span>
            <div className="min-w-0">
                <p className="text-[0.65rem] font-bold uppercase tracking-wide text-text-muted">
                    {label}
                </p>
                <p className="text-sm font-medium text-text-primary mt-0.5 truncate">{value}</p>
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
    const th = POSITION_THEME[member.position] ?? DEFAULT_THEME;
    const positionLabel = POSITION_LABELS[member.position] ?? member.position;
    const roleLabel = member.role
        ? member.role.charAt(0).toUpperCase() + member.role.slice(1)
        : null;
    const grad = `linear-gradient(135deg, ${th.a}, ${th.b})`;

    return (
        <div className="max-w-3xl space-y-6">
            {/* Hero card */}
            <div className="bg-surface border border-border rounded-3xl shadow-sm overflow-hidden">
                <div className="h-28 relative" style={{ background: grad }}>
                    <div
                        className="absolute -right-10 -top-10 w-40 h-40 rounded-full"
                        style={{ background: "rgba(255,255,255,.15)" }}
                    />
                    <div
                        className="absolute right-24 -bottom-12 w-32 h-32 rounded-full"
                        style={{ background: "rgba(255,255,255,.10)" }}
                    />
                </div>

                <div className="px-6 pb-6">
                    <div className="relative z-10 flex items-start gap-4 -mt-10">
                        <div
                            className="w-20 h-20 rounded-3xl flex items-center justify-center text-white text-3xl font-bold shrink-0 border-4 border-surface shadow-lg"
                            style={{ background: grad }}
                        >
                            {member.name?.charAt(0)?.toUpperCase() ?? "?"}
                        </div>
                        <div className="min-w-0 flex-1 pt-12">
                            <h2 className="text-xl font-bold text-text-primary truncate">
                                {member.name}
                            </h2>
                            <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                                <span
                                    className="text-xs font-bold px-2.5 py-1 rounded-full text-white"
                                    style={{ background: grad }}
                                >
                                    {positionLabel}
                                </span>
                                {member.role === "admin" && (
                                    <span className="flex items-center gap-1 text-xs font-bold px-2.5 py-1 rounded-full bg-amber-light text-amber">
                                        <ShieldCheck size={12} /> Admin
                                    </span>
                                )}
                                <span
                                    className="flex items-center gap-1 text-xs font-bold px-2.5 py-1 rounded-full"
                                    style={
                                        member.isActive
                                            ? { background: "#0d948818", color: "#0d9488" }
                                            : { background: "#dc262618", color: "#dc2626" }
                                    }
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

                    {/* Quick stats */}
                    <div className="grid grid-cols-3 gap-3 mt-6">
                        {[
                            { label: "Projects", value: projects.length },
                            { label: "Role", value: roleLabel ?? "—" },
                            { label: "Status", value: member.isActive ? "Active" : "Inactive" },
                        ].map((s) => (
                            <div
                                key={s.label}
                                className="rounded-2xl px-3 py-3 text-center"
                                style={{ background: `${th.a}12` }}
                            >
                                <div
                                    className="text-base font-bold truncate"
                                    style={{ color: th.a }}
                                >
                                    {s.value}
                                </div>
                                <div className="text-[0.65rem] font-semibold uppercase tracking-wide text-text-muted mt-0.5">
                                    {s.label}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {/* Contact info */}
            <div className="bg-surface border border-border rounded-2xl shadow-sm p-6">
                <h3 className="text-sm font-semibold text-text-primary mb-4">
                    Contact &amp; Details
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <InfoRow
                        icon={Mail}
                        label="Working Email"
                        value={member.workingEmail}
                        a="#4f46e5"
                        b="#8b5cf6"
                    />
                    <InfoRow
                        icon={Mail}
                        label="Personal Email"
                        value={member.personalEmail}
                        a="#2563eb"
                        b="#60a5fa"
                    />
                    <InfoRow
                        icon={Phone}
                        label="Contact Number"
                        value={member.contactNumber}
                        a="#0d9488"
                        b="#34d399"
                    />
                    <InfoRow
                        icon={Smartphone}
                        label="Alternate"
                        value={member.alternateNumber}
                        a="#0891b2"
                        b="#22d3ee"
                    />
                    <InfoRow
                        icon={Briefcase}
                        label="Role"
                        value={roleLabel}
                        a="#d97706"
                        b="#fbbf24"
                    />
                    <InfoRow
                        icon={User}
                        label="Position"
                        value={positionLabel}
                        a="#db2777"
                        b="#fb7185"
                    />
                </div>
            </div>

            {/* Projects */}
            <div className="bg-surface border border-border rounded-2xl shadow-sm p-6">
                <div className="flex items-center gap-2 mb-4">
                    <span
                        className="w-8 h-8 rounded-lg flex items-center justify-center text-white"
                        style={{ background: grad }}
                    >
                        <FolderOpen size={15} />
                    </span>
                    <h3 className="text-sm font-semibold text-text-primary">Assigned Projects</h3>
                    <span
                        className="text-xs font-bold px-2 py-0.5 rounded-full text-white"
                        style={{ background: grad }}
                    >
                        {projects.length}
                    </span>
                </div>

                {projects.length === 0 ? (
                    <div className="text-center py-8 rounded-xl border border-dashed border-border">
                        <FolderOpen size={28} className="text-text-muted opacity-40 mx-auto mb-2" />
                        <p className="text-sm text-text-muted">No projects assigned yet.</p>
                    </div>
                ) : (
                    <div className="flex flex-wrap gap-2">
                        {projects.map((p) => (
                            <span
                                key={p._id}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-sm font-medium border"
                                style={{
                                    color: th.a,
                                    borderColor: `${th.a}40`,
                                    background: `${th.a}0f`,
                                }}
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
