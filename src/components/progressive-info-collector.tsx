"use client";

import { useState } from "react";
import type { PostingActivity } from "@/types/unified-profile.types";
import styles from "./progressive-info-collector.module.css";

type ProgressiveInfoCollectorProps = {
  activity: PostingActivity;
};

export function ProgressiveInfoCollector({ activity }: ProgressiveInfoCollectorProps) {
  if (activity === "publish_institutional_offering") {
    return <InstitutionalFields />;
  }
  if (activity === "offer_service") {
    return <ServiceFields />;
  }
  if (activity === "advertise_inputs" || activity === "advertise_equipment") {
    return <SupplierFields />;
  }
  return null;
}

function InstitutionalFields() {
  return (
    <div className={styles.container}>
      <h2 className={styles.title}>Institution details</h2>
      <div className={styles.field}>
        <label className={styles.label} htmlFor="organisation_name">Organisation name *</label>
        <input id="organisation_name" className={styles.input} type="text" />
      </div>
      <div className={styles.field}>
        <label className={styles.label} htmlFor="representation_authority">
          Representation authority
        </label>
        <select id="representation_authority" className={styles.select} defaultValue="">
          <option value="">Select authority</option>
          <option value="authorised_officer">Authorised officer</option>
          <option value="director">Director</option>
          <option value="agent">Agent</option>
        </select>
      </div>
      <p className={styles.note}>
        Your institution will be verified before offerings are published.
      </p>
    </div>
  );
}

function ServiceFields() {
  const [method, setMethod] = useState("");
  return (
    <div className={styles.container}>
      <h2 className={styles.title}>Service details</h2>
      <div className={styles.field}>
        <label className={styles.label} htmlFor="coverage_area">Coverage area</label>
        <input id="coverage_area" className={styles.input} type="text" placeholder="e.g. Nakuru County" />
      </div>
      <div className={styles.field}>
        <label className={styles.label} htmlFor="quotation_method">Quotation method</label>
        <select
          id="quotation_method"
          className={styles.select}
          value={method}
          onChange={(e) => setMethod(e.target.value)}
        >
          <option value="">Select method</option>
          <option value="fixed">Fixed price</option>
          <option value="hourly">Hourly rate</option>
          <option value="per_acre">Per acre</option>
          <option value="per_animal">Per animal</option>
          <option value="quote_required">Quote required</option>
        </select>
      </div>
    </div>
  );
}

function SupplierFields() {
  return (
    <div className={styles.container}>
      <h2 className={styles.title}>Business details</h2>
      <div className={styles.field}>
        <label className={styles.label} htmlFor="business_name">Business name</label>
        <input id="business_name" className={styles.input} type="text" />
      </div>
      <p className={styles.note}>
        Business verification may be required for certain input categories.
      </p>
    </div>
  );
}