import { RADIUS_OPTIONS } from "@/types/geo.types";
import styles from "./radius-selector.module.css";

type Props = {
  value: number | null;
  onChange: (value: number | null) => void;
};

export function RadiusSelector({ value, onChange }: Props) {
  return (
    <div className={styles.container}>
      <label className={styles.label}>Radius</label>
      <select
        className={styles.select}
        value={value ?? ""}
        onChange={(e) => {
          const v = e.target.value;
          onChange(v === "" ? null : Number(v));
        }}
      >
        {RADIUS_OPTIONS.map((opt) => (
          <option key={opt.label} value={opt.value ?? ""}>
            {opt.label}
          </option>
        ))}
      </select>
    </div>
  );
}