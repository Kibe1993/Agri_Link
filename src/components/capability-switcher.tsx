"use client";

import { useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import type { Capability } from "@/types/auth.types";
import { getDashboardRoute } from "@/lib/routes";
import styles from "./capability-switcher.module.css";

const CAPABILITY_LABELS: Record<Capability, string> = {
  buyer: "Buying",
  individual_seller: "Selling",
  business_seller: "Selling",
  service_provider: "Services",
  supplier: "Supplying",
  institution_representative: "Institution",
  organisation_administrator: "Organisation",
};

type CapabilitySwitcherProps = {
  capabilities: Capability[];
  activeCapability: Capability | null;
};

export function CapabilitySwitcher({ capabilities, activeCapability }: CapabilitySwitcherProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);

  if (capabilities.length <= 1) return null;

  const uniqueLabels = new Set(capabilities.map((c) => CAPABILITY_LABELS[c]));
  if (uniqueLabels.size <= 1) return null;

  function handleSwitch(capability: Capability) {
    const route = getDashboardRoute([capability]);
    router.push(route);
    setIsOpen(false);
  }

  const currentLabel = activeCapability
    ? CAPABILITY_LABELS[activeCapability]
    : "Dashboard";

  return (
    <div className={styles.switcher}>
      <button
        type="button"
        className={styles.toggle}
        onClick={() => setIsOpen(!isOpen)}
        aria-expanded={isOpen}
      >
        {currentLabel}
        <span className={styles.caret} aria-hidden="true">▾</span>
      </button>
      {isOpen && (
        <ul className={styles.menu} role="menu">
          {capabilities.map((capability) => (
            <li key={capability} role="menuitem">
              <button
                type="button"
                className={styles.menuItem}
                onClick={() => handleSwitch(capability)}
              >
                {CAPABILITY_LABELS[capability]}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}