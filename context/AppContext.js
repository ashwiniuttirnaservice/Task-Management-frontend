"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AuthProvider,   useAuth }   from "@/context/AuthContext";
import { UIProvider,     useUI }     from "@/context/UIContext";
import { TeamProvider,   useTeam }   from "@/context/TeamContext";
import { TaskProvider,   useTask }   from "@/context/TaskContext";
import { ReportProvider, useReport } from "@/context/ReportContext";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30 * 1000,
      retry: 1,
    },
  },
});

export function AppProvider({ children }) {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <UIProvider>
          <TeamProvider>
            <TaskProvider>
              <ReportProvider>
                {children}
              </ReportProvider>
            </TaskProvider>
          </TeamProvider>
        </UIProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}

/** Merges all domain contexts into one object — existing components need no changes. */
export function useApp() {
  return {
    ...useAuth(),
    ...useUI(),
    ...useTeam(),
    ...useTask(),
    ...useReport(),
  };
}
