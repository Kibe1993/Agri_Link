import type { NLInterpretationResult } from "@/types/nl-search.types";
import styles from "./interpreted-filters-display.module.css";

type Props = {
  result: NLInterpretationResult;
};

export function InterpretedFiltersDisplay({ result }: Props) {
  const filters = result.interpretedFilters;

  return (
    <div className={styles.container}>
      {result.fallbackUsed && (
        <p className={styles.fallback}>
          We couldn&apos;t fully interpret your request. Showing keyword results — you can refine
          using the filters below.
        </p>
      )}

      {result.ambiguities.length > 0 && (
        <div className={styles.ambiguity}>
          <p className={styles.ambiguityTitle}>Please confirm the location:</p>
          {result.ambiguities.map((amb) => (
            <div key={amb.field} className={styles.ambiguityOptions}>
              {amb.matches.map((m) => (
                <label key={m.id} className={styles.ambiguityOption}>
                  <input type="radio" name={amb.field} value={m.id} />
                  {m.name}
                </label>
              ))}
            </div>
          ))}
        </div>
      )}

      <div className={styles.filters}>
        <p className={styles.title}>Interpreted filters:</p>
        <ul className={styles.filterList}>
          {filters.category && <li>Category: {filters.category}</li>}
          {filters.quantity != null && <li>Quantity: {filters.quantity}</li>}
          {filters.age_min != null && filters.age_max != null && (
            <li>Age: {filters.age_min}–{filters.age_max} {filters.age_unit}</li>
          )}
          {filters.weight_min != null && filters.weight_max != null && (
            <li>Weight: {filters.weight_min}–{filters.weight_max} {filters.weight_unit}</li>
          )}
          {filters.price_min != null && filters.price_max != null && (
            <li>Price: KES {filters.price_min}–{filters.price_max}</li>
          )}
        </ul>
        <p className={styles.confidence}>Confidence: {Math.round(result.confidence * 100)}%</p>
      </div>
    </div>
  );
}