import Link from "next/link";
import { Phone, MessageCircle, Lock } from "lucide-react";
import styles from "./seller-contact.module.css";

type Props = {
  phoneNumber: string | null;
  isLoggedIn: boolean;
  signInHref: string;
};

function normalizeWhatsapp(number: string): string {
  const digits = number.replace(/\D/g, "");
  if (digits.startsWith("0")) {
    return "254" + digits.slice(1);
  }
  if (digits.startsWith("254")) {
    return digits;
  }
  if (digits.length === 9) {
    return "254" + digits;
  }
  return digits;
}

export function SellerContact({ phoneNumber, isLoggedIn, signInHref }: Props) {
  if (!isLoggedIn) {
    return (
      <div className={styles.card}>
        <div className={styles.lockRow}>
          <Lock className={styles.lockIcon} aria-hidden="true" />
          <p className={styles.lockText}>Contact details hidden</p>
        </div>
        <p className={styles.hint}>
          Sign in to view the seller&apos;s phone number and get in touch directly.
        </p>
        <Link href={signInHref} className={styles.signInButton}>
          Sign in to view contact
        </Link>
      </div>
    );
  }

  if (!phoneNumber) {
    return (
      <div className={styles.card}>
        <p className={styles.noPhone}>This seller hasn&apos;t shared a phone number.</p>
      </div>
    );
  }

  const whatsapp = normalizeWhatsapp(phoneNumber);

  return (
    <div className={styles.card}>
      <h3 className={styles.title}>Contact seller</h3>
      <p className={styles.number}>{phoneNumber}</p>
      <div className={styles.actions}>
        <a href={`tel:${phoneNumber}`} className={styles.callButton}>
          <Phone className={styles.actionIcon} aria-hidden="true" />
          Call
        </a>
        <a
          href={`https://wa.me/${whatsapp}`}
          target="_blank"
          rel="noopener noreferrer"
          className={styles.whatsappButton}
        >
          <MessageCircle className={styles.actionIcon} aria-hidden="true" />
          WhatsApp
        </a>
      </div>
    </div>
  );
}