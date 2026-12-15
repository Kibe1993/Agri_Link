"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { MapPin } from "lucide-react";
import { SearchField } from "./ui/search-field";
import { routes } from "@/lib/routes";
import styles from "./hero-search.module.css";

type HeroSearchProps = {
  counties: Array<{ id: string; name: string }>;
};

export function HeroSearch({ counties }: HeroSearchProps) {
  const [searchValue, setSearchValue] = useState("");
  const [searchMode, setSearchMode] = useState<"keyword" | "natural-language">("keyword");
  const [county, setCounty] = useState("");
  const router = useRouter();

  function handleSubmit() {
    const params = new URLSearchParams();
    if (searchValue.trim()) params.set("q", searchValue.trim());
    if (county) params.set("county", county);
    const qs = params.toString();
    router.push(qs ? `${routes.MARKETPLACE}?${qs}` : routes.MARKETPLACE);
  }

  return (
    <div className={styles.container}>
      <SearchField
        value={searchValue}
        onChange={setSearchValue}
        onSubmit={handleSubmit}
        placeholder="Search maize, cattle, tractors, seeds..."
        mode={searchMode}
        onModeChange={setSearchMode}
      />
      <div className={styles.locationWrap}>
        <MapPin className={styles.locationIcon} aria-hidden="true" />
        <select
          className={styles.countySelect}
          value={county}
          onChange={(e) => setCounty(e.target.value)}
          aria-label="Filter by county"
        >
          <option value="">All counties</option>
          {counties.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}