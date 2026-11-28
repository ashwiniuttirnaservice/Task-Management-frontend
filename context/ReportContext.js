"use client";

import { createContext, useContext, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { computeStats } from "@/lib/helpers";
import { useUI } from "@/context/UIContext";

const ReportContext = createContext(null);

export function ReportProvider({ children }) {
  const { showToast } = useUI();
  const [reportMode, setReportMode] = useState("daily");

  const { data } = useQuery({
    queryKey: ["report", reportMode],
    queryFn:  () => api.getReport(reportMode),
    onError:  (err) => showToast(`Could not load report: ${err.message}`, "danger"),
  });

  const reportData = {
    data:  data?.tasks  || [],
    stats: data?.stats  || computeStats([]),
  };

  const value = { reportMode, setReportMode, reportData };

  return <ReportContext.Provider value={value}>{children}</ReportContext.Provider>;
}

export function useReport() {
  const ctx = useContext(ReportContext);
  if (!ctx) throw new Error("useReport must be used within ReportProvider");
  return ctx;
}
