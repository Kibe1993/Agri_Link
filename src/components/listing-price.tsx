import { MessageCircle } from "lucide-react";
import styles from "./listing-price.module.css";

type ListingPriceProps = {
  priceType: "fixed" | "quote" | null | undefined;
  price: number | null;
  priceUnit?: string | null;
};

export function ListingPrice({ priceType, price, priceUnit }: ListingPriceProps) {
  if (priceType === "quote" || price === null || price === 0) {
    return (
      <span className={styles.quoteBadge}>
        <MessageCircle className={styles.quoteIcon} aria-hidden="true" />
        Contact for pricing
      </span>
    );
  }

  const formattedPrice = price !== null ? `KES ${price.toLocaleString()}` : "KES —";
  const unit = priceUnit ? ` / ${priceUnit}` : "";

  return (
    <span className={styles.price}>
      {formattedPrice}
      {unit && <span className={styles.unit}>{unit}</span>}
    </span>
  );
}