"use client";

import { useEffect, useState, useCallback, useRef, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { CheckCircle, XCircle, Info, X } from "lucide-react";
import styles from "./toast.module.css";

export type ToastVariant = "success" | "error" | "info";

export type ToastItem = {
  id: number;
  message: string;
  variant: ToastVariant;
  duration: number;
};

type ToastContextValue = {
  showToast: (options: { message: string; variant?: ToastVariant; duration?: number }) => void;
  toasts: ToastItem[];
  dismissToast: (id: number) => void;
};

export function useToastContext(): ToastContextValue {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const idCounter = useRef(0);

  const dismissToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (options: { message: string; variant?: ToastVariant; duration?: number }) => {
      const id = ++idCounter.current;
      const toast: ToastItem = {
        id,
        message: options.message,
        variant: options.variant ?? "info",
        duration: options.duration ?? 4000,
      };
      setToasts((prev) => [...prev, toast]);
    },
    [],
  );

  return { showToast, toasts, dismissToast };
}

const VARIANT_ICONS: Record<ToastVariant, typeof CheckCircle> = {
  success: CheckCircle,
  error: XCircle,
  info: Info,
};

export function ToastContainer({ toasts, dismissToast }: { toasts: ToastItem[]; dismissToast: (id: number) => void }) {
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );

  if (!mounted) return null;

  return createPortal(
    <div className={styles.container} role="region" aria-label="Notifications" aria-live="polite" aria-atomic="true">
      {toasts.map((toast) => (
        <Toast key={toast.id} toast={toast} onDismiss={dismissToast} />
      ))}
    </div>,
    document.body,
  );
}

function Toast({ toast, onDismiss }: { toast: ToastItem; onDismiss: (id: number) => void }) {
  useEffect(() => {
    const timer = setTimeout(() => onDismiss(toast.id), toast.duration);
    return () => clearTimeout(timer);
  }, [toast.id, toast.duration, onDismiss]);

  const Icon = VARIANT_ICONS[toast.variant];

  return (
    <div className={`${styles.toast} ${styles[toast.variant]}`} role="alert">
      <Icon className={styles.icon} aria-hidden="true" />
      <span className={styles.message}>{toast.message}</span>
      <button
        type="button"
        className={styles.closeButton}
        onClick={() => onDismiss(toast.id)}
        aria-label="Dismiss notification"
      >
        <X className={styles.closeIcon} aria-hidden="true" />
      </button>
    </div>
  );
}