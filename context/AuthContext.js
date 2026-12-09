"use client";

import { createContext, useContext, useState, useEffect, useCallback } from "react";
import { loginAction, logoutAction, meAction } from "@/actions/authActions";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
    const [user, setUser] = useState(null);
    const [authLoading, setAuthLoading] = useState(true); // true until /me resolves

    // Restore session from cookie on mount via Server Action (server-to-server, no CORS)
    useEffect(() => {
        meAction()
            .then(({ data }) => setUser(data?.user ?? null))
            .catch(() => setUser(null))
            .finally(() => setAuthLoading(false));
    }, []);

    const login = useCallback(async (email, password) => {
        const result = await loginAction(email, password);
        if (result.error) throw new Error(result.error);
        const user = result.data?.user ?? null;
        setUser(user);
        return user;
    }, []);

    const logout = useCallback(async () => {
        await logoutAction().catch(() => {});
        setUser(null);
    }, []);

    const isAuthenticated = !!user;
    const isAdmin = user?.role === "admin";

    return (
        <AuthContext.Provider
            value={{ user, isAuthenticated, isAdmin, authLoading, login, logout }}
        >
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    const ctx = useContext(AuthContext);
    if (!ctx) throw new Error("useAuth must be used within AuthProvider");
    return ctx;
}
