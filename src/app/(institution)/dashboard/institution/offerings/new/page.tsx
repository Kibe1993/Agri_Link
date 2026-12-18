"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { createInstitutionalOfferingSchema } from "@/schemas/institutional-offering.schema";
import styles from "./page.module.css";

export default function CreateOfferingPage() {
  const router = useRouter();
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [categories, setCategories] = useState<Array<{ id: string; name: string }>>([]);
  const [organisations, setOrganisations] = useState<Array<{ id: string; name: string }>>([]);

  useEffect(() => {
    async function fetchOptions() {
      const [catRes, orgRes] = await Promise.all([
        fetch("/api/categories").then((r) => r.json().catch(() => ({ categories: [] }))),
        fetch("/api/organisations").then((r) => r.json().catch(() => ({ organisations: [] }))),
      ]);
      setCategories(catRes.categories ?? []);
      setOrganisations(orgRes.organisations ?? []);
    }
    fetchOptions();
  }, []);

  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(createInstitutionalOfferingSchema),
    defaultValues: {
      offering_type: "loan",
      application_method: "contact_enquiry",
      eligibility_criteria: [],
      intended_beneficiaries: [],
      geographic_availability: [],
      application_requirements: [],
      attributes: {},
    },
  });

  async function onSubmit(values: Record<string, unknown>) {
    setSubmitError(null);
    try {
      const response = await fetch("/api/institutional-offerings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.error ?? "Failed to create offering");
      }
      router.push("/dashboard/institution/offerings");
      router.refresh();
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : "Something went wrong");
    }
  }

  return (
    <div className={styles.page}>
      <h1 className={styles.title}>Create institutional offering</h1>
      <form className={styles.form} onSubmit={handleSubmit(onSubmit)} noValidate>
        <div className={styles.field}>
          <label className={styles.label} htmlFor="title">Title</label>
          <input id="title" className={styles.input} type="text" {...register("title")} />
          {errors.title && <span className={styles.error}>{errors.title.message}</span>}
        </div>
        <div className={styles.field}>
          <label className={styles.label} htmlFor="organisation_id">Organisation</label>
          <select id="organisation_id" className={styles.input} {...register("organisation_id")}>
            <option value="">Select organisation</option>
            {organisations.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
          </select>
          {errors.organisation_id && <span className={styles.error}>{errors.organisation_id.message}</span>}
        </div>
        <div className={styles.field}>
          <label className={styles.label} htmlFor="category_id">Category</label>
          <select id="category_id" className={styles.input} {...register("category_id")}>
            <option value="">Select category</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          {errors.category_id && <span className={styles.error}>{errors.category_id.message}</span>}
        </div>
        <div className={styles.field}>
          <label className={styles.label} htmlFor="description">Description</label>
          <textarea id="description" className={styles.textarea} rows={4} {...register("description")} />
        </div>
        <div className={styles.field}>
          <label className={styles.label} htmlFor="offering_type">Offering type</label>
          <select id="offering_type" className={styles.input} {...register("offering_type")}>
            <option value="loan">Loan</option>
            <option value="financing_programme">Financing programme</option>
            <option value="savings_product">Savings product</option>
            <option value="insurance_product">Insurance product</option>
            <option value="cooperative_programme">Cooperative programme</option>
            <option value="grant_initiative">Grant initiative</option>
          </select>
          {errors.offering_type && <span className={styles.error}>{errors.offering_type.message}</span>}
        </div>
        <div className={styles.field}>
          <label className={styles.label} htmlFor="application_method">Application method</label>
          <select id="application_method" className={styles.input} {...register("application_method")}>
            <option value="contact_enquiry">Contact enquiry</option>
            <option value="external_redirect">External redirect</option>
          </select>
          {errors.application_method && <span className={styles.error}>{errors.application_method.message}</span>}
        </div>
        <div className={styles.field}>
          <label className={styles.label} htmlFor="repayment_info">Repayment info</label>
          <textarea id="repayment_info" className={styles.textarea} rows={3} {...register("repayment_info")} />
        </div>
        {submitError && <div className={styles.errorBanner}>{submitError}</div>}
        <button type="submit" className={styles.submit} disabled={isSubmitting}>
          {isSubmitting ? "Creating..." : "Create offering"}
        </button>
      </form>
    </div>
  );
}