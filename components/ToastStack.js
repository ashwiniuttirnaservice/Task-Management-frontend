"use client";

import { useApp } from "@/context/AppContext";

const ICONS = {
  success: "bi-check-circle-fill text-success",
  danger: "bi-x-circle-fill text-danger",
  info: "bi-info-circle-fill text-primary"
};

export default function ToastStack() {
  const { toasts, dismissToast } = useApp();

  return (
    <div className="toast-container position-fixed bottom-0 end-0 p-3">
      {toasts.map((t) => (
        <div key={t.id} className="toast show align-items-center border-0" role="alert">
          <div className="d-flex">
            <div className="toast-body">
              <i className={`bi ${ICONS[t.type] || ICONS.success} me-2`}></i>
              {t.message}
            </div>
            <button
              type="button"
              className="btn-close me-2 m-auto"
              onClick={() => dismissToast(t.id)}
              aria-label="Close"
            ></button>
          </div>
        </div>
      ))}
    </div>
  );
}
