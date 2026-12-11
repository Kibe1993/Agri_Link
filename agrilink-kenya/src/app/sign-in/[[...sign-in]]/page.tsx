import { ClerkSignIn } from "@/components/clerk-auth";
import styles from "./page.module.css";

export default function SignInPage() {
  return (
    <div className={styles.container}>
      <h1 className={styles.title}>Sign in to Agrilink</h1>
      <ClerkSignIn />
    </div>
  );
}