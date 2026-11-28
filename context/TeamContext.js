"use client";

import { createContext, useContext, useCallback, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useUI } from "@/context/UIContext";

const TeamContext = createContext(null);

export function TeamProvider({ children }) {
  const { showToast, closeTeamModal } = useUI();
  const queryClient = useQueryClient();

  const { data } = useQuery({
    queryKey: ["team"],
    queryFn:  () => api.getTeamList(),
  });

  const teamList = data?.members || [];

  // employeeName -> [projects] map
  const team = useMemo(() => {
    const obj = {};
    teamList.forEach((m) => { obj[m.name] = m.projects; });
    return obj;
  }, [teamList]);

  const invalidateTeam = () => queryClient.invalidateQueries({ queryKey: ["team"] });

  const createMutation = useMutation({
    mutationFn: (payload) => api.createTeamMember(payload),
    onSuccess: () => { invalidateTeam(); closeTeamModal(); showToast("Team member added successfully."); },
    onError:   (err) => showToast(`Save failed: ${err.message}`, "danger"),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }) => api.updateTeamMember(id, payload),
    onSuccess: () => { invalidateTeam(); closeTeamModal(); showToast("Team member updated successfully."); },
    onError:   (err) => showToast(`Save failed: ${err.message}`, "danger"),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => api.deleteTeamMember(id),
    onSuccess: () => { invalidateTeam(); showToast("Team member deleted.", "danger"); },
    onError:   (err) => showToast(`Delete failed: ${err.message}`, "danger"),
  });

  const saveTeamMember = useCallback(async (payload, id) => {
    if (id) updateMutation.mutate({ id, payload });
    else    createMutation.mutate(payload);
    return true;
  }, [createMutation, updateMutation]);

  const removeTeamMember = useCallback((id) => deleteMutation.mutate(id), [deleteMutation]);
  const refreshTeam      = useCallback(() => invalidateTeam(), [queryClient]);

  const value = { teamList, team, refreshTeam, saveTeamMember, removeTeamMember };

  return <TeamContext.Provider value={value}>{children}</TeamContext.Provider>;
}

export function useTeam() {
  const ctx = useContext(TeamContext);
  if (!ctx) throw new Error("useTeam must be used within TeamProvider");
  return ctx;
}
