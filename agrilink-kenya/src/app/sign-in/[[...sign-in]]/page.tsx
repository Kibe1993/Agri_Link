import { ClerkSignIn } from "@/components/clerk-auth";
import styles from "./page.module.css";

export default function SignInPage() {
  return (
    <div className={styles.container}>
      <div className={styles.intro}>
        <p className={styles.eyebrow}>Your market, in reach</p>
        <h1 className={styles.title}>Sign in to Agrilink</h1>
        <p className={styles.subtitle}>Pick up where your farm business left off.</p>
      </div>
      <ClerkSignIn />
    </div>
  );
}
