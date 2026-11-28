"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";

export default function AuthGuard({ children }) {
  const { isAuthenticated, authLoading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.replace("/login");
    }
  }, [isAuthenticated, authLoading, router]);

  if (authLoading) {
    return (
      <div className="d-flex align-items-center justify-content-center" style={{ minHeight: "100vh" }}>
        <div className="text-center">
          <i className="bi bi-arrow-repeat" style={{ fontSize: "2rem", color: "var(--accent)" }}></i>
          <p className="text-muted-sm mt-2">Loading…</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) return null;

  return children;
}
