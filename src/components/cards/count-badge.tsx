import styles from "./count-badge.module.css";

type CountBadgeProps = {
  count: number | null | undefined;
  label: string;
};

/**
 * Renders a small numeric count next to a card interaction icon.
 * Suppresses rendering when count is 0, null, or undefined (zero-count
 * convention — spec §8.4.1 R4) and tolerates legacy payloads that omit
 * the count field (graceful degradation — spec §8.4.3 E1).
 */
export function CountBadge({ count, label }: CountBadgeProps) {
  if (!count || count <= 0) return null;
  return (
    <span className={styles.count} aria-label={label}>
      {count > 999 ? "999+" : count}
    </span>
  );
}