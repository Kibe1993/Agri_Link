import { MessageCircle } from "lucide-react";
import styles from "./profile-messages.module.css";

export function ProfileMessages() {
  return (
    <div className={styles.container}>
      <div className={styles.icon}>
        <MessageCircle size={48} />
      </div>
      <h1 className={styles.title}>Messages</h1>
      <p className={styles.placeholder}>
        Messaging is not yet available on AgriLink.
      </p>
      <p className={styles.subtext}>
        We&apos;re working on a way for buyers and sellers to connect directly. Check back soon.
      </p>
    </div>
  );
}