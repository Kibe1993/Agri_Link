"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { useFocusTrap } from "@/components/ui/use-focus-trap";
import styles from "./bottom-sheet.module.css";

type BottomSheetProps = {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  maxHeight?: string;
};

export function BottomSheet({ open, onClose, title, children, maxHeight }: BottomSheetProps) {
  const sheetRef = useRef<HTMLElement>(null);
  const titleId = "bottom-sheet-title";

  useFocusTrap(sheetRef, open);

  useEffect(() => {
    if (!open) return;
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handleEscape);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", handleEscape);
      document.body.style.overflow = "";
    };
  }, [open, onClose]);

  if (!open) return null;

  const bodyStyle = maxHeight
    ? ({ "--sheet-max-height": maxHeight } as React.CSSProperties)
    : undefined;

  return (
    <div className={styles.overlay} onClick={onClose}>
      <aside
        ref={sheetRef}
        className={styles.sheet}
        style={bodyStyle}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
      >
        <div className={styles.dragHandle} aria-hidden="true" />
        <header className={styles.header}>
          <h2 id={titleId} className={styles.title}>{title}</h2>
        </header>
        <div className={styles.body}>{children}</div>
      </aside>
    </div>
  );
}