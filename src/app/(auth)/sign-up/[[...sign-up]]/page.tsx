import { ClerkSignUp } from "@/components/clerk-auth";
import styles from "./page.module.css";

export default function SignUpPage() {
  return (
    <div className={styles.container}>
      <h1 className={styles.title}>Create your Agrilink account</h1>
      <ClerkSignUp />
    </div>
  );
}