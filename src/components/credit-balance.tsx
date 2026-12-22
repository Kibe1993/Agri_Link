"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { Coins } from "lucide-react";
import styles from "./credit-balance.module.css";

type CreditBalanceProps = {
  username: string;
};

export function CreditBalance({ username }: CreditBalanceProps) {
  const { data: balance } = useQuery<number>({
    queryKey: ["credit-balance", username],
    queryFn: async () => {
      const res = await fetch(`/api/profile/${username}/credits/balance`, {
        cache: "no-store",
      });
      if (!res.ok) throw new Error(`Failed to fetch credit balance: ${res.status}`);
      const body = (await res.json()) as { totalRemaining?: number };
      return body.totalRemaining ?? 0;
    },
    staleTime: 30_000,
    gcTime: 5 * 60_000,
    refetchInterval: 60_000,
    refetchOnWindowFocus: true,
    retry: 1,
  });

  if (balance === undefined || balance === null) return null;

  return (
    <Link
      href={`/profile/${username}/credits`}
      className={styles.link}
      aria-label={`${balance} credit${balance !== 1 ? "s" : ""} available`}
      title={`${balance} credit${balance !== 1 ? "s" : ""} available — click to buy more`}
    >
      <Coins className={styles.icon} aria-hidden="true" />
      <span className={styles.count}>{balance}</span>
    </Link>
  );
}