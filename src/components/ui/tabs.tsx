"use client";

import { useRef, useState, useCallback, type KeyboardEvent } from "react";
import styles from "./tabs.module.css";

type Tab = {
  id: string;
  label: string;
};

type TabsProps = {
  tabs: Tab[];
  activeId: string;
  onChange: (id: string) => void;
  variant?: "underline" | "pills";
  ariaLabel?: string;
};

export function Tabs({ tabs, activeId, onChange, variant = "underline", ariaLabel = "Tabs" }: TabsProps) {
  const [focusIndex, setFocusIndex] = useState(() => tabs.findIndex((t) => t.id === activeId));
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const handleKeyDown = useCallback(
    (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
      if (event.key === "ArrowRight" || event.key === "ArrowDown") {
        event.preventDefault();
        const nextIndex = (index + 1) % tabs.length;
        setFocusIndex(nextIndex);
        tabRefs.current[nextIndex]?.focus();
      } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
        event.preventDefault();
        const prevIndex = (index - 1 + tabs.length) % tabs.length;
        setFocusIndex(prevIndex);
        tabRefs.current[prevIndex]?.focus();
      } else if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        const tab = tabs[index];
        if (tab) onChange(tab.id);
      } else if (event.key === "Home") {
        event.preventDefault();
        setFocusIndex(0);
        tabRefs.current[0]?.focus();
      } else if (event.key === "End") {
        event.preventDefault();
        const lastIndex = tabs.length - 1;
        setFocusIndex(lastIndex);
        tabRefs.current[lastIndex]?.focus();
      }
    },
    [tabs, onChange],
  );

  return (
    <div className={`${styles.tabs} ${styles[variant]}`} role="tablist" aria-label={ariaLabel}>
      {tabs.map((tab, index) => {
        const isActive = tab.id === activeId;
        const isFocused = index === focusIndex;
        return (
          <button
            key={tab.id}
            ref={(el) => { tabRefs.current[index] = el; }}
            type="button"
            role="tab"
            id={`tab-${tab.id}`}
            aria-selected={isActive}
            aria-controls={`tabpanel-${tab.id}`}
            tabIndex={isFocused ? 0 : -1}
            className={`${styles.tab} ${isActive ? styles.tabActive : ""}`}
            onClick={() => onChange(tab.id)}
            onKeyDown={(e) => handleKeyDown(e, index)}
          >
            {tab.label}
          </button>
        );
      })}
    </div>
  );
}