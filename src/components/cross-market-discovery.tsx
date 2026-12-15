import Link from "next/link";
import { Briefcase, Building2 } from "lucide-react";
import styles from "./cross-market-discovery.module.css";

type CrossMarketItem = {
  id: string;
  title: string;
  offering_family: string;
  category_name: string | null;
  slug?: string;
};

type Props = {
  items: CrossMarketItem[];
};

export function CrossMarketDiscovery({ items }: Props) {
  if (items.length === 0) return null;

  const services = items.filter((i) => i.offering_family === "professional_service");
  const institutional = items.filter((i) => i.offering_family === "institutional_offer");

  return (
    <div className={styles.container}>
      <h2 className={styles.title}>You might also need</h2>
      <p className={styles.subtitle}>
        Related offerings from other categories to support your farming needs.
      </p>

      {services.length > 0 && (
        <section className={styles.section}>
          <h3 className={styles.sectionTitle}>
            <Briefcase className={styles.sectionIcon} />
            Professional services
          </h3>
          <ul className={styles.list}>
            {services.slice(0, 4).map((item) => (
              <li key={item.id} className={styles.listItem}>
                <Link href={`/services/${item.id}`} className={styles.link}>
                  {item.title}
                </Link>
                {item.category_name && (
                  <span className={styles.category}>{item.category_name}</span>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}

      {institutional.length > 0 && (
        <section className={styles.section}>
          <h3 className={styles.sectionTitle}>
            <Building2 className={styles.sectionIcon} />
            Financial products
          </h3>
          <ul className={styles.list}>
            {institutional.slice(0, 4).map((item) => (
              <li key={item.id} className={styles.listItem}>
                <Link href={`/finance/${item.id}`} className={styles.link}>
                  {item.title}
                </Link>
                {item.category_name && (
                  <span className={styles.category}>{item.category_name}</span>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}