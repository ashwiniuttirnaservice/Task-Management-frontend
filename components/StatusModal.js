"use client";

import { useState, useEffect } from "react";
import { useApp } from "@/context/AppContext";

export default function StatusModal() {
  const { tasks, statusModalTaskId, setStatusModalTaskId, changeStatus } = useApp();
  const task = tasks.find((t) => t._id === statusModalTaskId);
  const [value, setValue] = useState("Pending");

  useEffect(() => {
    if (task) setValue(task.status);
  }, [task]);

  if (!statusModalTaskId || !task) return null;

  return (
    <>
      <div className="modal fade show d-block" tabIndex="-1">
        <div className="modal-dialog modal-dialog-centered modal-sm">
          <div className="modal-content">
            <div className="modal-header">
              <h5 className="modal-title"><i className="bi bi-arrow-repeat"></i> Update Status</h5>
              <button type="button" className="btn-close" onClick={() => setStatusModalTaskId(null)}></button>
            </div>
            <div className="modal-body">
              <label className="form-label">New Status</label>
              <select className="form-select" value={value} onChange={(e) => setValue(e.target.value)}>
                <option value="Pending">Pending</option>
                <option value="In Progress">In Progress</option>
                <option value="Completed">Completed</option>
              </select>
            </div>
            <div className="modal-footer">
              <button type="button" className="btn btn-outline-modern" onClick={() => setStatusModalTaskId(null)}>Cancel</button>
              <button type="button" className="btn btn-primary-modern" onClick={() => changeStatus(task._id, value)}>Update</button>
            </div>
          </div>
        </div>
      </div>
      <div className="modal-backdrop fade show"></div>
    </>
  );
}
