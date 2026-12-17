"use client";

import {
  Sprout,
  ShoppingBasket,
  Package,
  Tractor,
  Wrench,
  Users,
  Building2,
  MoreHorizontal,
  Check,
} from "lucide-react";
import type { ActivityLabel } from "@/types/unified-profile.types";
import styles from "./activity-multi-select.module.css";

type ActivityOption = {
  value: ActivityLabel;
  label: string;
  icon: typeof Sprout;
};

const ACTIVITY_OPTIONS: ActivityOption[] = [
  { value: "farmer_livestock_keeper", label: "Farmer / Livestock keeper", icon: Sprout },
  { value: "produce_trader", label: "Produce trader", icon: ShoppingBasket },
  { value: "input_supplier", label: "Input supplier", icon: Package },
  { value: "equipment_dealer", label: "Equipment dealer", icon: Tractor },
  { value: "service_provider", label: "Service provider", icon: Wrench },
  { value: "cooperative_sacco", label: "Cooperative / SACCO", icon: Users },
  { value: "agricultural_institution", label: "Agricultural institution", icon: Building2 },
  { value: "other", label: "Other", icon: MoreHorizontal },
];

type ActivityMultiSelectProps = {
  value: ActivityLabel[];
  onChange: (value: ActivityLabel[]) => void;
  optional?: boolean;
};

export function ActivityMultiSelect({ value, onChange, optional }: ActivityMultiSelectProps) {
  function toggle(activity: ActivityLabel) {
    if (value.includes(activity)) {
      onChange(value.filter((a) => a !== activity));
    } else {
      onChange([...value, activity]);
    }
  }

  return (
    <div className={styles.field}>
      <label className={styles.label}>
        What do you do? {optional && <span className={styles.optional}>(optional)</span>}
      </label>
      <div className={styles.grid} role="group" aria-label="Activities">
        {ACTIVITY_OPTIONS.map((option) => {
          const Icon = option.icon;
          const selected = value.includes(option.value);
          return (
            <button
              key={option.value}
              type="button"
              className={`${styles.chip} ${selected ? styles.chipSelected : ""}`}
              onClick={() => toggle(option.value)}
              aria-pressed={selected}
            >
              <Icon className={styles.chipIcon} aria-hidden="true" />
              <span className={styles.chipLabel}>{option.label}</span>
              {selected && <Check className={styles.checkIcon} aria-hidden="true" />}
            </button>
          );
        })}
      </div>
    </div>
  );
}