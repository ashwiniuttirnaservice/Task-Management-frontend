"use client";

import { useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AuthProvider } from "@/context/AuthContext";
import { UIProvider } from "@/context/UIContext";

export function AppProvider({ children }) {
    // useState prevents the QueryClient from being shared across requests in SSR
    const [queryClient] = useState(
        () =>
            new QueryClient({
                defaultOptions: { queries: { staleTime: 30 * 1000, retry: 1 } },
            })
    );

    return (
        <QueryClientProvider client={queryClient}>
            <AuthProvider>
                <UIProvider>{children}</UIProvider>
            </AuthProvider>
        </QueryClientProvider>
    );
}
