"use client";

import { useState, useRef, useCallback, useEffect, type KeyboardEvent } from "react";
import { usePathname, useRouter } from "next/navigation";
import { ShoppingBag, Store, Wrench, Truck, Building2, Briefcase, ChevronDown } from "lucide-react";
import type { LucideIcon } from "lucide-react";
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

const CAPABILITY_ICONS: Record<Capability, LucideIcon> = {
  buyer: ShoppingBag,
  individual_seller: Store,
  business_seller: Store,
  service_provider: Wrench,
  supplier: Truck,
  institution_representative: Building2,
  organisation_administrator: Briefcase,
};

type CapabilitySwitcherProps = {
  capabilities: Capability[];
  activeCapability: Capability | null;
};

export function CapabilitySwitcher({ capabilities, activeCapability }: CapabilitySwitcherProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);
  const [focusIndex, setFocusIndex] = useState(0);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const handleClose = useCallback(() => {
    setIsOpen(false);
    toggleRef.current?.focus();
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      if (toggleRef.current && !toggleRef.current.contains(target) &&
          !itemRefs.current.some((ref) => ref?.contains(target))) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isOpen]);

  if (capabilities.length <= 1) return null;

  const uniqueLabels = new Set(capabilities.map((c) => CAPABILITY_LABELS[c]));
  if (uniqueLabels.size <= 1) return null;

  function handleSwitch(capability: Capability) {
    const route = getDashboardRoute([capability]);
    router.push(route);
    handleClose();
  }

  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      const nextIndex = (index + 1) % capabilities.length;
      setFocusIndex(nextIndex);
      itemRefs.current[nextIndex]?.focus();
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      const prevIndex = (index - 1 + capabilities.length) % capabilities.length;
      setFocusIndex(prevIndex);
      itemRefs.current[prevIndex]?.focus();
    } else if (event.key === "Escape") {
      event.preventDefault();
      handleClose();
    } else if (event.key === "Home") {
      event.preventDefault();
      setFocusIndex(0);
      itemRefs.current[0]?.focus();
    } else if (event.key === "End") {
      event.preventDefault();
      const lastIndex = capabilities.length - 1;
      setFocusIndex(lastIndex);
      itemRefs.current[lastIndex]?.focus();
    } else if (event.key === "Tab") {
      handleClose();
    }
  }

  function handleToggleKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    if (event.key === "ArrowDown" || event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      setIsOpen(true);
      setFocusIndex(0);
      requestAnimationFrame(() => itemRefs.current[0]?.focus());
    }
  }

  const currentLabel = activeCapability
    ? CAPABILITY_LABELS[activeCapability]
    : "Dashboard";
  const CurrentIcon = activeCapability ? CAPABILITY_ICONS[activeCapability] : Briefcase;

  return (
    <div className={styles.switcher}>
      <button
        ref={toggleRef}
        type="button"
        className={styles.toggle}
        onClick={() => setIsOpen(!isOpen)}
        onKeyDown={handleToggleKeyDown}
        aria-expanded={isOpen}
        aria-haspopup="menu"
      >
        <CurrentIcon className={styles.toggleIcon} aria-hidden="true" />
        {currentLabel}
        <ChevronDown className={styles.caret} aria-hidden="true" />
      </button>
      {isOpen && (
        <ul className={styles.menu} role="menu">
          {capabilities.map((capability, index) => {
            const Icon = CAPABILITY_ICONS[capability];
            return (
              <li key={capability} role="menuitem">
                <button
                  ref={(el) => { itemRefs.current[index] = el; }}
                  type="button"
                  className={styles.menuItem}
                  onClick={() => handleSwitch(capability)}
                  onKeyDown={(e) => handleKeyDown(e, index)}
                  tabIndex={index === focusIndex ? 0 : -1}
                >
                  <Icon className={styles.menuItemIcon} aria-hidden="true" />
                  {CAPABILITY_LABELS[capability]}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}