"use client";

import { useEffect } from "react";
import { useRouter, usePathname } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { Loader2 } from "lucide-react";

const ADMIN_ONLY_PATHS = ["/dashboard", "/members", "/projects", "/reports", "/tasks"];

// Employees may open a single project page (/projects/<id>, read-only) but not the projects list.
const EMPLOYEE_ALLOWED = [/^\/projects\/[^/]+/];

export default function AuthGuard({ children }) {
    const { isAuthenticated, isAdmin, authLoading } = useAuth();
    const router = useRouter();
    const pathname = usePathname();

    useEffect(() => {
        if (authLoading) return;
        if (!isAuthenticated) {
            router.replace("/login");
            return;
        }
        if (
            !isAdmin &&
            ADMIN_ONLY_PATHS.some((p) => pathname.startsWith(p)) &&
            !EMPLOYEE_ALLOWED.some((re) => re.test(pathname))
        ) {
            router.replace("/my-tasks");
        }
    }, [isAuthenticated, isAdmin, authLoading, pathname, router]);

    if (authLoading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-bg">
                <div className="text-center">
                    <Loader2 size={36} className="text-primary animate-spin inline-block" />
                    <p className="text-sm text-text-muted mt-2">Loading…</p>
                </div>
            </div>
        );
    }

    if (!isAuthenticated) return null;

    return children;
}
