"use client";

import { useState } from "react";
import styles from "./service-enquiry-form.module.css";

type Props = {
  serviceOfferingId: string;
};

export function ServiceEnquiryForm({ serviceOfferingId }: Props) {
  const [message, setMessage] = useState("");
  const [contactMethod, setContactMethod] = useState<"telephone" | "whatsapp">("telephone");
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (message.length < 10) {
      setError("Message must be at least 10 characters");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/service-enquiry", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ service_offering_id: serviceOfferingId, message, contact_method: contactMethod }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({ message: "Failed to send enquiry" }));
        throw new Error(err.message);
      }
      setSuccess(true);
      setMessage("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to send enquiry");
    } finally {
      setSubmitting(false);
    }
  };

  if (success) {
    return (
      <div className={styles.success}>
        <p className={styles.successText}>Your enquiry has been sent. The provider will respond soon.</p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className={styles.form}>
      <label className={styles.field}>
        <span className={styles.label}>Message</span>
        <textarea
          className={styles.textarea}
          rows={4}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Describe what you need..."
          minLength={10}
          maxLength={5000}
        />
      </label>
      <label className={styles.field}>
        <span className={styles.label}>Preferred contact method</span>
        <select
          className={styles.select}
          value={contactMethod}
          onChange={(e) => setContactMethod(e.target.value as "telephone" | "whatsapp")}
        >
          <option value="telephone">Telephone</option>
          <option value="whatsapp">WhatsApp</option>
        </select>
      </label>
      {error && <p className={styles.error}>{error}</p>}
      <button type="submit" disabled={submitting} className={styles.submitButton}>
        {submitting ? "Sending..." : "Send enquiry"}
      </button>
    </form>
  );
}