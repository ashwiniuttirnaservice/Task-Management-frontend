"use client";

/**
 * AppContext — thin composer.
 * Nests all domain providers and re-exports a single useApp() hook
 * so no existing component import needs to change.
 *
 * Provider order (outer → inner):
 *   Auth > UI > Team > Task > Report
 *
 * Each inner context can safely call its parent's hook (e.g. useUI inside TaskContext).
 */

import { AuthProvider,   useAuth }   from "@/context/AuthContext";
import { UIProvider,     useUI }     from "@/context/UIContext";
import { TeamProvider,   useTeam }   from "@/context/TeamContext";
import { TaskProvider,   useTask }   from "@/context/TaskContext";
import { ReportProvider, useReport } from "@/context/ReportContext";

export function AppProvider({ children }) {
  return (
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
