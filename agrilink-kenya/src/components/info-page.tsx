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
    <article className={styles.page}>
      <header className={styles.header}>
        <p className={styles.eyebrow}>AgriLink Kenya <span aria-hidden="true">/</span> Field guide</p>
        <h1 className={styles.title}>{title}</h1>
        {description && <p className={styles.description}>{description}</p>}
        {lastUpdated && <p className={styles.updated}>Last updated: {lastUpdated}</p>}
      </header>
      <div className={styles.content}>{children}</div>
    </article>
  );
}

export function infoMetadata(title: string): Metadata {
  return { title };
}
