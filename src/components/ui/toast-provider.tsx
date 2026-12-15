"use client";

import { createContext, useContext, type ReactNode } from "react";
import { useToastContext, ToastContainer, type ToastVariant } from "./toast";

type ToastContextValue = {
  showToast: (options: { message: string; variant?: ToastVariant; duration?: number }) => void;
};

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const { showToast, toasts, dismissToast } = useToastContext();

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <ToastContainer toasts={toasts} dismissToast={dismissToast} />
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const context = useContext(ToastContext);
  if (!context) {
    return { showToast: () => {} };
  }
  return context;
}