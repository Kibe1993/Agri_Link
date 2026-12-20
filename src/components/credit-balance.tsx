"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { Coins } from "lucide-react";
import styles from "./credit-balance.module.css";

type CreditBalanceProps = {
  username: string;
};

export function CreditBalance({ username }: CreditBalanceProps) {
  const [balance, setBalance] = useState<number | null>(null);

  const fetchBalance = useCallback(async () => {
    try {
      const res = await fetch(`/api/profile/${username}/credits`, {
        cache: "no-store",
      });
      if (!res.ok) return;
      const body = (await res.json()) as {
        credits?: { totalRemaining?: number };
      };
      setBalance(body.credits?.totalRemaining ?? 0);
    } catch {
      // network error — keep previous balance or hide
    }
  }, [username]);

  useEffect(() => {
    fetchBalance();
    const onFocus = () => fetchBalance();
    window.addEventListener("focus", onFocus);
    const interval = setInterval(fetchBalance, 30_000);
    return () => {
      window.removeEventListener("focus", onFocus);
      clearInterval(interval);
    };
  }, [fetchBalance]);

  if (balance === null) return null;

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