import * as XLSX from "xlsx";
import { isOverdue } from "./helpers";

export function tasksToSheetData(list) {
    return list.map((t) => ({
        Employee: t.employeeName,
        Project: t.projectName || "",
        Module: t.moduleName || "",
        "Module Path": (t.modulePath ?? []).join(" / "),
        "Task Title": t.title,
        Description: t.description,
        Priority: t.priority,
        Status: t.status,
        "Start Date": t.startDate,
        "Start Time": t.startTime || "",
        Deadline: t.deadline,
        "End Time": t.endTime || "",
        Overdue: isOverdue(t) ? "Yes" : "No",
    }));
}

export function exportTasksToExcel(list, filename, sheetName = "Tasks") {
    const ws = XLSX.utils.json_to_sheet(tasksToSheetData(list));
    ws["!cols"] = [
        { wch: 16 },
        { wch: 20 },
        { wch: 18 },
        { wch: 30 },
        { wch: 26 },
        { wch: 36 },
        { wch: 10 },
        { wch: 14 },
        { wch: 12 },
        { wch: 10 },
        { wch: 12 },
        { wch: 10 },
        { wch: 9 },
    ];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, sheetName);
    XLSX.writeFile(wb, filename);
}
