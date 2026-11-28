"use client";

import { createContext, useContext, useState, useCallback, useMemo, useEffect } from "react";
import { api } from "@/lib/api";
import { useUI } from "@/context/UIContext";

const TeamContext = createContext(null);

export function TeamProvider({ children }) {
  const { showToast } = useUI();

  const [teamList, setTeamList] = useState([]);

  // employeeName -> [projects], derived for the many places that key off name
  const team = useMemo(() => {
    const obj = {};
    teamList.forEach((m) => { obj[m.name] = m.projects; });
    return obj;
  }, [teamList]);

  const refreshTeam = useCallback(async () => {
    const res = await api.getTeamList();
    setTeamList(res.data?.members || []);
  }, []);

  useEffect(() => { refreshTeam(); }, [refreshTeam]);

  const saveTeamMember = useCallback(async (payload, id) => {
    try {
      if (id) {
        await api.updateTeamMember(id, payload);
        showToast("Team member updated successfully.");
      } else {
        await api.createTeamMember(payload);
        showToast("Team member added successfully.");
      }
      await refreshTeam();
      return true;
    } catch (err) {
      showToast(`Save failed: ${err.message}`, "danger");
      return false;
    }
  }, [refreshTeam, showToast]);

  const removeTeamMember = useCallback(async (id) => {
    try {
      await api.deleteTeamMember(id);
      await refreshTeam();
      showToast("Team member deleted.", "danger");
    } catch (err) {
      showToast(`Delete failed: ${err.message}`, "danger");
    }
  }, [refreshTeam, showToast]);

  const value = { teamList, team, refreshTeam, saveTeamMember, removeTeamMember };

  return <TeamContext.Provider value={value}>{children}</TeamContext.Provider>;
}

export function useTeam() {
  const ctx = useContext(TeamContext);
  if (!ctx) throw new Error("useTeam must be used within TeamProvider");
  return ctx;
}
