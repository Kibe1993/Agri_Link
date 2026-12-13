import type { ReactNode } from "react";
import styles from "./page-header.module.css";

type PageHeaderProps = {
  title: string;
  description?: string;
  primaryAction?: ReactNode;
};

export function PageHeader({ title, description, primaryAction }: PageHeaderProps) {
  return (
    <header className={styles.header}>
      <div className={styles.text}>
        <h1 className={styles.title}>{title}</h1>
        {description ? <p className={styles.description}>{description}</p> : null}
      </div>
      {primaryAction ? <div className={styles.action}>{primaryAction}</div> : null}
    </header>
  );
}