"use client";

import { Sprout, ShoppingCart, Briefcase, Landmark, X } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useEffect } from "react";
import styles from "./listing-type-selector.module.css";

export type ListingType = "produce" | "products" | "services" | "institutional";

type ListingTypeOption = {
  type: ListingType;
  label: string;
  description: string;
  icon: LucideIcon;
};

const OPTIONS: ListingTypeOption[] = [
  {
    type: "produce",
    label: "Produce",
    description: "Fresh agricultural produce — crops, livestock, poultry, and eggs.",
    icon: Sprout,
  },
  {
    type: "products",
    label: "Products",
    description: "Farm equipment, inputs, tools, and machinery.",
    icon: ShoppingCart,
  },
  {
    type: "services",
    label: "Services",
    description: "Professional agricultural services — consulting, veterinary, training.",
    icon: Briefcase,
  },
  {
    type: "institutional",
    label: "Finance",
    description: "Loans, savings, insurance, and grant programmes from institutions.",
    icon: Landmark,
  },
];

type ListingTypeSelectorProps = {
  open: boolean;
  onClose: () => void;
  onSelect: (type: ListingType) => void;
};

export function ListingTypeSelector({ open, onClose, onSelect }: ListingTypeSelectorProps) {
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

  return (
    <div className={styles.overlay} onClick={onClose}>
      <div
        className={styles.panel}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Select listing type"
      >
        <div className={styles.dragHandle} aria-hidden="true" />
        <header className={styles.header}>
          <h2 className={styles.title}>What are you posting?</h2>
          <button
            type="button"
            className={styles.closeButton}
            onClick={onClose}
            aria-label="Close"
          >
            <X className={styles.closeIcon} aria-hidden="true" />
          </button>
        </header>
        <div className={styles.options}>
          {OPTIONS.map((option) => {
            const Icon = option.icon;
            return (
              <button
                key={option.type}
                type="button"
                className={styles.option}
                onClick={() => onSelect(option.type)}
              >
                <div className={styles.optionIconWrap}>
                  <Icon className={styles.optionIcon} aria-hidden="true" />
                </div>
                <div className={styles.optionText}>
                  <span className={styles.optionLabel}>{option.label}</span>
                  <span className={styles.optionDescription}>{option.description}</span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}