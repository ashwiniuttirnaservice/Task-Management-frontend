"use client";

import { createContext, useContext, useState, useCallback, useEffect } from "react";
import { api } from "@/lib/api";
import { computeStats } from "@/lib/helpers";
import { useUI } from "@/context/UIContext";
import { useTask } from "@/context/TaskContext";

const ReportContext = createContext(null);

export function ReportProvider({ children }) {
  const { showToast } = useUI();
  const { tasks }     = useTask();

  const [reportMode, setReportMode] = useState("daily");
  const [reportData, setReportData] = useState({ data: [], stats: computeStats([]) });

  const refreshReport = useCallback(async (range) => {
    try {
      const res = await api.getReport(range);
      setReportData({
        data:  res.data?.tasks || [],
        stats: res.data?.stats || computeStats([]),
      });
    } catch (err) {
      showToast(`Could not load report: ${err.message}`, "danger");
    }
  }, [showToast]);

  // Re-fetch whenever reportMode or the task list changes
  useEffect(() => { refreshReport(reportMode); }, [reportMode, tasks, refreshReport]);

  const value = { reportMode, setReportMode, reportData };

  return <ReportContext.Provider value={value}>{children}</ReportContext.Provider>;
}

export function useReport() {
  const ctx = useContext(ReportContext);
  if (!ctx) throw new Error("useReport must be used within ReportProvider");
  return ctx;
}
