"use client";

import React from "react";
import { useUIStore } from "@/store/ui-store";
import { CheckCircle2, AlertCircle, Info, X } from "lucide-react";

export function ToastContainer() {
  const { toasts, removeToast } = useUIStore();
  if (toasts.length === 0) return null;

  return (
    <div className="fixed top-4 right-4 z-50 flex flex-col gap-2 w-80 pointer-events-none">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={`pointer-events-auto flex items-center gap-2.5 px-4 py-3 rounded-xl shadow-lg border text-sm font-medium bg-white ${
            toast.type === "success"
              ? "border-emerald-200 text-emerald-900"
              : toast.type === "error"
              ? "border-red-200 text-red-900"
              : "border-blue-200 text-blue-900"
          }`}
        >
          {toast.type === "success" && (
            <CheckCircle2 className="w-4 h-4 text-[#16A34A] shrink-0" />
          )}
          {toast.type === "error" && (
            <AlertCircle className="w-4 h-4 text-[#DC2626] shrink-0" />
          )}
          {toast.type === "info" && (
            <Info className="w-4 h-4 text-[#2563EB] shrink-0" />
          )}
          <span className="flex-1 text-xs">{toast.message}</span>
          <button
            onClick={() => removeToast(toast.id)}
            className="text-slate-400 hover:text-slate-600"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
}
