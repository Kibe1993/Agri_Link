"use client";

import { useRouter } from "next/navigation";
import {
  Wheat,
  Beef,
  Package,
  Tractor,
  Wrench,
  Building2,
  MessageCircle,
  MoreHorizontal,
  type LucideIcon,
} from "lucide-react";
import { routes } from "@/lib/routes";
import type { PostingActivity } from "@/types/unified-profile.types";
import styles from "./activity-selector.module.css";

type ActivityCard = {
  activity: PostingActivity;
  label: string;
  description: string;
  icon: LucideIcon;
};

const ACTIVITY_CARDS: ActivityCard[] = [
  { activity: "sell_produce", label: "Sell produce", description: "Sell crops, harvested produce, or agricultural products", icon: Wheat },
  { activity: "sell_livestock", label: "Sell livestock", description: "Sell cattle, goats, sheep, poultry, and other livestock", icon: Beef },
  { activity: "advertise_inputs", label: "Advertise inputs", description: "Fertilisers, seeds, animal feeds, pesticides", icon: Package },
  { activity: "advertise_equipment", label: "Advertise equipment", description: "Tractors, machinery, sprayers, and other equipment", icon: Tractor },
  { activity: "offer_service", label: "Offer service", description: "Veterinary, tractor hire, spraying, transport, and other services", icon: Wrench },
  { activity: "publish_institutional_offering", label: "Publish institutional offering", description: "Loans, SACCO programmes, or institutional offerings", icon: Building2 },
  { activity: "start_discussion", label: "Start a discussion", description: "Ask questions, share experiences, or discuss topics", icon: MessageCircle },
  { activity: "other", label: "Other", description: "Other agricultural posting activity", icon: MoreHorizontal },
];

export function ActivitySelector() {
  const router = useRouter();

  function handleSelect(activity: PostingActivity) {
    router.push(routes.CREATE_ACTIVITY(activity));
  }

  return (
    <div className={styles.container}>
      <header className={styles.header}>
        <h1 className={styles.title}>What would you like to do?</h1>
        <p className={styles.subtitle}>Select an activity to get started</p>
      </header>
      <div className={styles.grid}>
        {ACTIVITY_CARDS.map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.activity}
              type="button"
              className={styles.card}
              onClick={() => handleSelect(card.activity)}
            >
              <Icon className={styles.cardIcon} />
              <span className={styles.cardLabel}>{card.label}</span>
              <span className={styles.cardDescription}>{card.description}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}