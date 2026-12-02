"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { Kanban, Mail, Lock, AlertCircle, Loader2 } from "lucide-react";

export default function LoginPage() {
    const { login, isAuthenticated, isAdmin, authLoading } = useAuth();
    const router = useRouter();

    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    // Already authenticated — send straight to their home
    useEffect(() => {
        if (!authLoading && isAuthenticated) {
            router.replace(isAdmin ? "/dashboard" : "/my-tasks");
        }
    }, [authLoading, isAuthenticated, isAdmin, router]);

    async function handleSubmit(e) {
        e.preventDefault();
        setError("");
        setLoading(true);
        try {
            const userData = await login(email, password);
            const role = userData?.role ?? "employee";
            router.replace(role === "admin" ? "/dashboard" : "/my-tasks");
        } catch (err) {
            setError(err.message || "Login failed. Check your email and password.");
            setLoading(false);
        }
        // Don't setLoading(false) on success — keep spinner until navigation lands
    }

    // Suppress the form while session check is in-flight to avoid flash
    if (authLoading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-bg">
                <Loader2 size={28} className="text-primary animate-spin" />
            </div>
        );
    }

    return (
        <div className="min-h-screen flex items-center justify-center bg-bg px-4 py-10">
            <div className="w-full max-w-sm">
                {/* Brand mark */}
                <div className="flex flex-col items-center mb-8">
                    <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-primary to-violet-600 flex items-center justify-center shadow-[0_8px_24px_rgba(79,70,229,.4)] mb-4">
                        <Kanban size={26} className="text-white" />
                    </div>
                    <h1 className="text-2xl font-bold text-text-primary font-display tracking-tight">
                        Uttirna-TaskPilot
                    </h1>
                    <p className="text-sm text-text-muted mt-1">Internal Team Management</p>
                </div>

                {/* Card */}
                <div className="bg-surface border border-border rounded-2xl shadow-md p-7">
                    <h2 className="text-base font-semibold text-text-primary mb-5">
                        Sign in to your account
                    </h2>

                    <form onSubmit={handleSubmit} className="space-y-4" autoComplete="off">
                        {/* Email */}
                        <div>
                            <label className="block text-xs font-semibold text-text-secondary mb-1.5">
                                Working Email
                            </label>
                            <div className="relative">
                                <Mail
                                    size={15}
                                    className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted pointer-events-none"
                                />
                                <input
                                    type="email"
                                    required
                                    autoFocus
                                    placeholder="you@uttirna.in"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-border bg-surface text-text-primary text-sm placeholder:text-text-muted focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all"
                                />
                            </div>
                        </div>

                        {/* Password */}
                        <div>
                            <label className="block text-xs font-semibold text-text-secondary mb-1.5">
                                Password
                            </label>
                            <div className="relative">
                                <Lock
                                    size={15}
                                    className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted pointer-events-none"
                                />
                                <input
                                    type="password"
                                    required
                                    placeholder="••••••••"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-border bg-surface text-text-primary text-sm placeholder:text-text-muted focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all"
                                />
                            </div>
                        </div>

                        {/* Error */}
                        {error && (
                            <div className="flex items-start gap-2 px-3 py-2.5 rounded-xl bg-danger-light border border-danger/20 text-danger text-sm">
                                <AlertCircle size={15} className="shrink-0 mt-0.5" />
                                <span>{error}</span>
                            </div>
                        )}

                        {/* Submit */}
                        <button
                            type="submit"
                            disabled={loading}
                            className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-gradient-to-r from-primary to-primary-dark text-white text-sm font-semibold shadow-[0_4px_12px_rgba(79,70,229,.35)] hover:-translate-y-px hover:shadow-[0_8px_18px_rgba(79,70,229,.45)] disabled:opacity-60 disabled:cursor-not-allowed transition-all mt-1"
                        >
                            {loading ? (
                                <>
                                    <Loader2 size={15} className="animate-spin" />
                                    Signing in…
                                </>
                            ) : (
                                "Sign In"
                            )}
                        </button>
                    </form>
                </div>

                <p className="text-center text-xs text-text-muted mt-6">
                    Contact your admin if you need access.
                </p>
            </div>
        </div>
    );
}
