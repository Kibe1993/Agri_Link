import { ClerkSignUp } from "@/components/clerk-auth";
import styles from "./page.module.css";

export default function SignUpPage() {
  return (
    <div className={styles.container}>
      <div className={styles.intro}>
        <p className={styles.eyebrow}>Grow your reach</p>
        <h1 className={styles.title}>Create your Agrilink account</h1>
        <p className={styles.subtitle}>Join growers, buyers and traders building stronger local markets.</p>
      </div>
      <ClerkSignUp />
    </div>
  );
}
