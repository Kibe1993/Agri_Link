import type { Metadata } from "next";
import styles from "./info-page.module.css";

type Props = {
  title: string;
  description?: string;
  lastUpdated?: string;
  children: React.ReactNode;
};

export function InfoPage({ title, description, lastUpdated, children }: Props) {
  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <h1 className={styles.title}>{title}</h1>
        {description && <p className={styles.description}>{description}</p>}
        {lastUpdated && <p className={styles.updated}>Last updated: {lastUpdated}</p>}
      </header>
      <div className={styles.content}>{children}</div>
    </div>
  );
}

export function infoMetadata(title: string): Metadata {
  return { title };
}