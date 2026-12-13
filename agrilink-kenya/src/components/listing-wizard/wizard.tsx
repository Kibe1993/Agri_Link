"use client";

import { useState, useCallback, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import type { CategoryTreeNode, CategoryAttribute } from "@/types/category.types";
import type { County } from "@/types/auth.types";
import type { Listing } from "@/types/listing.types";
import { CategoryAttributeForm } from "@/components/category-attribute-form";
import { ImageUploader } from "@/components/image-uploader";
import styles from "./wizard.module.css";

type WizardProps = {
  categoryTree: CategoryTreeNode[];
  counties: County[];
};

type FormData = {
  category_id: string;
  title: string;
  description: string;
  condition: "new" | "used" | "refurbished" | "not_applicable";
  price: string;
  price_unit: string;
  quantity_available: string;
  quantity_unit: string;
  location_id: string;
  attributes: Record<string, unknown>;
  contact_preferences: { telephone: boolean; whatsapp: boolean };
};

const STEPS = [
  "Category",
  "Details",
  "Images",
  "Pricing",
  "Location",
  "Contact",
  "Preview",
] as const;

const EMPTY_FORM: FormData = {
  category_id: "",
  title: "",
  description: "",
  condition: "not_applicable",
  price: "",
  price_unit: "",
  quantity_available: "",
  quantity_unit: "",
  location_id: "",
  attributes: {},
  contact_preferences: { telephone: true, whatsapp: true },
};

export function ListingWizard({ categoryTree, counties }: WizardProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [step, setStep] = useState(0);
  const [form, setForm] = useState<FormData>(EMPTY_FORM);
  const [listingId, setListingId] = useState<string | null>(null);
  const [categoryAttributes, setCategoryAttributes] = useState<CategoryAttribute[]>([]);
  const [errors, setErrors] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [publishing, setPublishing] = useState(false);
  const [paymentStatus, setPaymentStatus] = useState<string | null>(null);

  const selectedCategory = findCategoryById(categoryTree, form.category_id);

  useEffect(() => {
    const draftId = searchParams.get("draft");
    if (!draftId) return;
    fetch(`/api/listings/${draftId}`)
      .then((res) => res.ok ? res.json() : null)
      .then((data) => {
        setListingId(draftId);
        if (!data?.listing) return;
        const l = data.listing as Listing;
        setForm({
          category_id: l.category_id,
          title: l.title,
          description: l.description ?? "",
          condition: l.condition,
          price: l.price ? String(l.price) : "",
          price_unit: l.price_unit ?? "",
          quantity_available: l.quantity_available != null ? String(l.quantity_available) : "",
          quantity_unit: l.quantity_unit ?? "",
          location_id: l.location_id ?? "",
          attributes: l.attributes as Record<string, unknown>,
          contact_preferences: (l.contact_preferences as { telephone: boolean; whatsapp: boolean }) ?? { telephone: true, whatsapp: true },
        });
      })
      .catch(() => { /* draft not found, start fresh */ });
  }, [searchParams]);

  const updateField = useCallback(<K extends keyof FormData>(key: K, value: FormData[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  }, []);

  function handleCategorySelect(categoryId: string, attributes: CategoryAttribute[]) {
    updateField("category_id", categoryId);
    setCategoryAttributes(attributes);
    updateField("attributes", {});
  }

  async function autoSave(): Promise<boolean> {
    if (!form.category_id || !form.title) return true;
    setSaving(true);
    setSubmitError(null);
    try {
      const payload = {
        category_id: form.category_id,
        title: form.title,
        description: form.description || null,
        price: parseFloat(form.price) || 0,
        price_unit: form.price_unit || null,
        quantity_available: form.quantity_available ? parseFloat(form.quantity_available) : null,
        quantity_unit: form.quantity_unit || null,
        condition: form.condition,
        location_id: form.location_id || null,
        attributes: form.attributes,
        contact_preferences: form.contact_preferences,
      };

      if (!listingId) {
        const res = await fetch("/api/listings", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        if (!res.ok) {
          const body = await res.json();
          throw new Error(body.error ?? "Failed to create draft");
        }
        const data = (await res.json()) as { listing: Listing };
        setListingId(data.listing.id);
        const params = new URLSearchParams(searchParams.toString());
        params.set("draft", data.listing.id);
        router.replace(`/dashboard/sell?${params.toString()}`, { scroll: false });
      } else {
        const res = await fetch(`/api/listings/${listingId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        if (!res.ok) {
          const body = await res.json();
          throw new Error(body.error ?? "Failed to save draft");
        }
      }
      return true;
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : "Save failed");
      return false;
    } finally {
      setSaving(false);
    }
  }

  function validateStep(): boolean {
    const errs: string[] = [];
    switch (step) {
      case 0:
        if (!form.category_id) errs.push("Please select a category");
        break;
      case 1:
        if (!form.title || form.title.length < 3) errs.push("Title must be at least 3 characters");
        break;
      case 3:
        if (!form.price || parseFloat(form.price) <= 0) errs.push("Price must be positive");
        break;
      case 4:
        if (!form.location_id) errs.push("Please select your county");
        break;
    }
    setErrors(errs);
    return errs.length === 0;
  }

  async function nextStep() {
    if (!validateStep()) return;
    const ok = await autoSave();
    if (!ok) return;
    setStep((s) => Math.min(s + 1, STEPS.length - 1));
  }

  function prevStep() {
    setErrors([]);
    setStep((s) => Math.max(s - 1, 0));
  }

  async function submitListing() {
    const ok = await autoSave();
    if (!ok) return;
    if (!listingId) return;

    setPublishing(true);
    setPaymentStatus(null);
    setSubmitError(null);

    try {
      const res = await fetch(`/api/listings/${listingId}/publish`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ useCredit: false }),
      });

      if (!res.ok) {
        const body = await res.json();
        throw new Error(body.error ?? "Failed to publish listing");
      }

      const data = (await res.json()) as { paymentId?: string; status: string };

      if (data.status === "pending_review") {
        setPaymentStatus("pending_review");
        router.push("/dashboard/seller");
        return;
      }

      if (data.paymentId) {
        setPaymentStatus("pending");
        for (let i = 0; i < 10; i++) {
          await new Promise((resolve) => setTimeout(resolve, Math.min(2000 * 2 ** i, 30000)));
          const pollRes = await fetch(`/api/payments/${data.paymentId}`);
          if (!pollRes.ok) continue;
          const pollData = (await pollRes.json()) as { payment?: { status: string } };
          const status = pollData.payment?.status;
          if (status === "successful") {
            setPaymentStatus("pending_review");
            router.push("/dashboard/seller");
            return;
          }
          if (status === "failed" || status === "cancelled") {
            throw new Error("Payment failed. Please try again.");
          }
        }
        setPaymentStatus("timeout");
        setSubmitError("Payment prompt expired. Please try again.");
      }
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : "Publishing failed");
    } finally {
      setPublishing(false);
    }
  }

  return (
    <div className={styles.wizard}>
      <ol className={styles.steps}>
        {STEPS.map((label, i) => (
          <li
            key={label}
            className={`${styles.stepItem} ${i === step ? styles.stepActive : ""} ${i < step ? styles.stepDone : ""}`}
          >
            <span className={styles.stepNumber}>{i + 1}</span>
            <span className={styles.stepLabel}>{label}</span>
          </li>
        ))}
      </ol>

      <div className={styles.content}>
        {step === 0 && (
          <CategoryStep
            categoryTree={categoryTree}
            selectedId={form.category_id}
            onSelect={handleCategorySelect}
          />
        )}
        {step === 1 && (
          <DetailsStep
            form={form}
            updateField={updateField}
            categoryAttributes={categoryAttributes}
            selectedCategoryName={selectedCategory?.name ?? ""}
          />
        )}
        {step === 2 && listingId && (
          <ImageUploader listingId={listingId} />
        )}
        {step === 2 && !listingId && (
          <p className={styles.hint}>Save the draft first to upload images.</p>
        )}
        {step === 3 && (
          <PricingStep form={form} updateField={updateField} />
        )}
        {step === 4 && (
          <LocationStep
            counties={counties}
            selectedId={form.location_id}
            onSelect={(id) => updateField("location_id", id)}
          />
        )}
        {step === 5 && (
          <ContactStep
            preferences={form.contact_preferences}
            onChange={(prefs) => updateField("contact_preferences", prefs)}
          />
        )}
        {step === 6 && (
          <PreviewStep form={form} categoryName={selectedCategory?.name ?? ""} counties={counties} />
        )}
      </div>

      {errors.length > 0 && (
        <div className={styles.errors}>
          {errors.map((e) => (
            <span key={e} className={styles.errorText}>{e}</span>
          ))}
        </div>
      )}
      {submitError && <span className={styles.errorText}>{submitError}</span>}

      <div className={styles.actions}>
        {step > 0 && (
          <button type="button" className={styles.secondaryButton} onClick={prevStep}>
            Back
          </button>
        )}
        {step < STEPS.length - 1 ? (
          <button type="button" className={styles.primaryButton} onClick={nextStep} disabled={saving}>
            {saving ? "Saving…" : "Continue"}
          </button>
        ) : (
          <button type="button" className={styles.primaryButton} onClick={submitListing} disabled={saving || publishing}>
            {publishing
              ? paymentStatus === "pending" ? "Check your phone for the M-Pesa prompt…"
              : paymentStatus === "timeout" ? "Payment timed out"
              : "Processing…"
              : "Confirm and pay"}
          </button>
        )}
      </div>
    </div>
  );
}

function findCategoryById(tree: CategoryTreeNode[], id: string): CategoryTreeNode | null {
  for (const node of tree) {
    if (node.id === id) return node;
    const found = findCategoryById(node.subcategories, id);
    if (found) return found;
  }
  return null;
}

type CategoryStepProps = {
  categoryTree: CategoryTreeNode[];
  selectedId: string;
  onSelect: (id: string, attributes: CategoryAttribute[]) => void;
};

function CategoryStep({ categoryTree, selectedId, onSelect }: CategoryStepProps) {
  const [expanded, setExpanded] = useState<string | null>(null);
  return (
    <div className={styles.stepContent}>
      <h2 className={styles.stepTitle}>Select a category</h2>
      <div className={styles.categoryGrid}>
        {categoryTree.map((cat) => (
          <div key={cat.id} className={styles.categoryCard}>
            <button
              type="button"
              className={`${styles.categoryButton} ${selectedId === cat.id ? styles.categorySelected : ""}`}
              onClick={() => onSelect(cat.id, [])}
            >
              {cat.name}
            </button>
            {cat.subcategories.length > 0 && (
              <>
                <button
                  type="button"
                  className={styles.expandButton}
                  onClick={() => setExpanded(expanded === cat.id ? null : cat.id)}
                >
                  {expanded === cat.id ? "−" : "+"}
                </button>
                {expanded === cat.id && (
                  <div className={styles.subcategories}>
                    {cat.subcategories.map((sub) => (
                      <button
                        key={sub.id}
                        type="button"
                        className={`${styles.subcategoryButton} ${selectedId === sub.id ? styles.categorySelected : ""}`}
                        onClick={() => onSelect(sub.id, sub.attributes ?? [])}
                      >
                        {sub.name}
                      </button>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

type DetailsStepProps = {
  form: FormData;
  updateField: <K extends keyof FormData>(key: K, value: FormData[K]) => void;
  categoryAttributes: CategoryAttribute[];
  selectedCategoryName: string;
};

function DetailsStep({ form, updateField, categoryAttributes, selectedCategoryName }: DetailsStepProps) {
  return (
    <div className={styles.stepContent}>
      <h2 className={styles.stepTitle}>Product details</h2>
      {selectedCategoryName && (
        <p className={styles.hint}>Category: {selectedCategoryName}</p>
      )}
      <label className={styles.field}>
        <span className={styles.label}>Title</span>
        <input
          className={styles.input}
          type="text"
          value={form.title}
          onChange={(e) => updateField("title", e.target.value)}
          placeholder="e.g. Grade A Maize, 90kg bags"
        />
      </label>
      <label className={styles.field}>
        <span className={styles.label}>Description</span>
        <textarea
          className={styles.textarea}
          rows={4}
          value={form.description}
          onChange={(e) => updateField("description", e.target.value)}
          placeholder="Describe your product — quality, origin, availability..."
        />
      </label>
      <label className={styles.field}>
        <span className={styles.label}>Condition</span>
        <select
          className={styles.select}
          value={form.condition}
          onChange={(e) => updateField("condition", e.target.value as FormData["condition"])}
        >
          <option value="not_applicable">Not applicable</option>
          <option value="new">New</option>
          <option value="used">Used</option>
          <option value="refurbished">Refurbished</option>
        </select>
      </label>
      {categoryAttributes.length > 0 && (
        <fieldset className={styles.fieldset}>
          <legend className={styles.legend}>Category-specific attributes</legend>
          <CategoryAttributeForm
            attributes={categoryAttributes}
            values={form.attributes}
            onChange={(attrs) => updateField("attributes", attrs)}
          />
        </fieldset>
      )}
    </div>
  );
}

type PricingStepProps = {
  form: FormData;
  updateField: <K extends keyof FormData>(key: K, value: FormData[K]) => void;
};

function PricingStep({ form, updateField }: PricingStepProps) {
  return (
    <div className={styles.stepContent}>
      <h2 className={styles.stepTitle}>Pricing & quantity</h2>
      <div className={styles.fieldRow}>
        <label className={styles.field}>
          <span className={styles.label}>Price (KES)</span>
          <input
            className={styles.input}
            type="number"
            step="0.01"
            min="0"
            value={form.price}
            onChange={(e) => updateField("price", e.target.value)}
            placeholder="0.00"
          />
        </label>
        <label className={styles.field}>
          <span className={styles.label}>Price unit (optional)</span>
          <input
            className={styles.input}
            type="text"
            value={form.price_unit}
            onChange={(e) => updateField("price_unit", e.target.value)}
            placeholder="e.g. per bag, per kg"
          />
        </label>
      </div>
      <div className={styles.fieldRow}>
        <label className={styles.field}>
          <span className={styles.label}>Quantity available</span>
          <input
            className={styles.input}
            type="number"
            step="0.01"
            min="0"
            value={form.quantity_available}
            onChange={(e) => updateField("quantity_available", e.target.value)}
            placeholder="e.g. 100"
          />
        </label>
        <label className={styles.field}>
          <span className={styles.label}>Quantity unit</span>
          <input
            className={styles.input}
            type="text"
            value={form.quantity_unit}
            onChange={(e) => updateField("quantity_unit", e.target.value)}
            placeholder="e.g. bags, kg"
          />
        </label>
      </div>
    </div>
  );
}

type LocationStepProps = {
  counties: County[];
  selectedId: string;
  onSelect: (id: string) => void;
};

function LocationStep({ counties, selectedId, onSelect }: LocationStepProps) {
  return (
    <div className={styles.stepContent}>
      <h2 className={styles.stepTitle}>Location</h2>
      <label className={styles.field}>
        <span className={styles.label}>County</span>
        <select
          className={styles.select}
          value={selectedId}
          onChange={(e) => onSelect(e.target.value)}
        >
          <option value="" disabled>Select county</option>
          {counties.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
      </label>
    </div>
  );
}

type ContactStepProps = {
  preferences: { telephone: boolean; whatsapp: boolean };
  onChange: (prefs: { telephone: boolean; whatsapp: boolean }) => void;
};

function ContactStep({ preferences, onChange }: ContactStepProps) {
  return (
    <div className={styles.stepContent}>
      <h2 className={styles.stepTitle}>Contact preferences</h2>
      <p className={styles.hint}>Choose how buyers can contact you.</p>
      <label className={styles.checkboxLabel}>
        <input
          type="checkbox"
          checked={preferences.telephone}
          onChange={(e) => onChange({ ...preferences, telephone: e.target.checked })}
        />
        <span>Allow phone calls</span>
      </label>
      <label className={styles.checkboxLabel}>
        <input
          type="checkbox"
          checked={preferences.whatsapp}
          onChange={(e) => onChange({ ...preferences, whatsapp: e.target.checked })}
        />
        <span>Allow WhatsApp messages</span>
      </label>
    </div>
  );
}

type PreviewStepProps = {
  form: FormData;
  categoryName: string;
  counties: County[];
};

function PreviewStep({ form, categoryName, counties }: PreviewStepProps) {
  const county = counties.find((c) => c.id === form.location_id);
  return (
    <div className={styles.stepContent}>
      <h2 className={styles.stepTitle}>Preview</h2>
      <div className={styles.previewCard}>
        <h3 className={styles.previewTitle}>{form.title || "Untitled listing"}</h3>
        <p className={styles.previewCategory}>{categoryName}</p>
        {form.description && <p className={styles.previewText}>{form.description}</p>}
        <div className={styles.previewRow}>
          <span className={styles.previewLabel}>Price:</span>
          <span className={styles.previewValue}>
            KES {form.price || "0"}{form.price_unit ? ` ${form.price_unit}` : ""}
          </span>
        </div>
        {form.quantity_available && (
          <div className={styles.previewRow}>
            <span className={styles.previewLabel}>Quantity:</span>
            <span className={styles.previewValue}>
              {form.quantity_available} {form.quantity_unit}
            </span>
          </div>
        )}
        {county && (
          <div className={styles.previewRow}>
            <span className={styles.previewLabel}>Location:</span>
            <span className={styles.previewValue}>{county.name}</span>
          </div>
        )}
      </div>
      <p className={styles.hint}>
        Click &quot;Confirm and pay&quot; to submit your listing. You will receive an M-Pesa prompt to pay the listing fee. Your listing will enter pending review after payment is confirmed.
      </p>
    </div>
  );
}