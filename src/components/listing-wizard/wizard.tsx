"use client";

import { useState, useCallback, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import type { CategoryTreeNode, CategoryAttribute } from "@/types/category.types";
import type { County } from "@/types/auth.types";
import type { GeographicalEntity } from "@/types/geo.types";
import type { Listing } from "@/types/listing.types";
import { CategoryAttributeForm } from "@/components/category-attribute-form";
import { MediaUploader } from "@/components/media-uploader";
import { Button } from "@/components/ui/button";
import { FormField } from "@/components/ui/form-field";
import type { ListingType } from "@/components/posting/listing-type-selector";
import { ListingCardDispatcher, type DispatchableListing } from "@/components/cards/listing-card-dispatcher";
import { PhoneNumberPrompt } from "@/components/phone-number-prompt";
import { buildCanonicalPayload, LISTING_TYPE_ACTIVITY_MAP } from "@listing-shared/index";
import type { CanonicalFormState, ListingType as CanonicalListingType } from "@listing-shared/index";
import styles from "./wizard.module.css";

// Web uses "institutional"; the canonical/shared type uses "finance".
// Map at the boundary — full web rename is deferred to a later cleanup.
const WEB_TO_CANONICAL_TYPE: Record<ListingType, CanonicalListingType> = {
  produce: "produce",
  products: "products",
  services: "services",
  institutional: "finance",
};

type WizardProps = {
  categoryTree: CategoryTreeNode[];
  counties: County[];
  listingType?: ListingType;
};

type FormData = {
  category_id: string;
  custom_category: string;
  title: string;
  description: string;
  condition: "new" | "used" | "refurbished" | "not_applicable";
  price: string;
  price_type: "fixed" | "quote";
  price_unit: string;
  quantity_available: string;
  quantity_unit: string;
  location_id: string;
  locality: string;
  attributes: Record<string, unknown>;
  contact_preferences: { telephone: boolean; whatsapp: boolean };
  type_specific: Record<string, string>;
};

const STEPS = [
  "Category",
  "Details",
  "Pricing",
  "Location",
  "Media",
  "Preview",
] as const;

const EMPTY_FORM: FormData = {
  category_id: "",
  custom_category: "",
  title: "",
  description: "",
  condition: "not_applicable",
  price: "",
  price_type: "fixed",
  price_unit: "",
  quantity_available: "",
  quantity_unit: "",
  location_id: "",
  locality: "",
  attributes: {},
  contact_preferences: { telephone: true, whatsapp: true },
  type_specific: {},
};

export function ListingWizard({ categoryTree, counties, listingType = "produce" }: WizardProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [step, setStep] = useState(0);
  const [form, setForm] = useState<FormData>(EMPTY_FORM);
  const [listingId, setListingId] = useState<string | null>(null);
  const [categoryAttributes, setCategoryAttributes] = useState<CategoryAttribute[]>([]);
  const [errors, setErrors] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [needsPhoneNumber, setNeedsPhoneNumber] = useState(false);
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
          category_id: l.category_id ?? "",
          custom_category: l.custom_category ?? "",
          title: l.title,
          description: l.description ?? "",
          condition: l.condition,
          price: l.price ? String(l.price) : "",
          price_type: (l as { price_type?: "fixed" | "quote" }).price_type ?? "fixed",
          price_unit: l.price_unit ?? "",
          quantity_available: l.quantity_available != null ? String(l.quantity_available) : "",
          quantity_unit: l.quantity_unit ?? "",
          location_id: l.location_id ?? "",
          locality: (l as { locality?: string }).locality ?? "",
          attributes: l.attributes as Record<string, unknown>,
          contact_preferences: (l.contact_preferences as { telephone: boolean; whatsapp: boolean }) ?? { telephone: true, whatsapp: true },
          type_specific: (l.attributes as Record<string, unknown>)?.type_specific as Record<string, string> ?? {},
        });
      })
      .catch(() => { /* draft not found, start fresh */ });
  }, [searchParams]);

  const updateField = useCallback(<K extends keyof FormData>(key: K, value: FormData[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  }, []);

  function handleCategorySelect(categoryId: string, attributes: CategoryAttribute[]) {
    updateField("category_id", categoryId);
    updateField("custom_category", "");
    setCategoryAttributes(attributes);
    updateField("attributes", {});
  }

  function handleCustomCategoryChange(value: string) {
    updateField("custom_category", value);
    if (value) {
      updateField("category_id", "");
      setCategoryAttributes([]);
    }
  }

  async function autoSave(): Promise<boolean> {
    if (!form.category_id || !form.title) return true;
    setSaving(true);
    setSubmitError(null);
    try {
      // Convert string-based FormData → CanonicalFormState → canonical payload.
      // buildCanonicalPayload encodes all null-vs-empty, default, and nesting
      // rules once (D4/D5/D6/D7/D8/D9/D10/D11/D14).
      const canonicalState: CanonicalFormState = {
        category_id: form.category_id || null,
        custom_category: form.custom_category || null,
        title: form.title,
        description: form.description || null,
        price: form.price ? parseFloat(form.price) : null,
        price_type: form.price_type,
        price_unit: form.price_unit || null,
        quantity_available: form.quantity_available ? parseFloat(form.quantity_available) : null,
        quantity_unit: form.quantity_unit || null,
        condition: form.condition,
        location_id: form.location_id || null,
        locality: form.locality || null,
        attributes: form.attributes,
        type_specific: form.type_specific,
        contact_preferences: form.contact_preferences,
        images: [],
      };
      const payload = buildCanonicalPayload(canonicalState, WEB_TO_CANONICAL_TYPE[listingType]);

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
        router.replace(`/create?${params.toString()}`, { scroll: false });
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
        if (!form.category_id && !form.custom_category.trim()) errs.push("Please select a category or enter a custom one");
        break;
      case 1:
        if (!form.title || form.title.length < 3) errs.push("Title must be at least 3 characters");
        break;
      case 2:
        if (!form.price || parseFloat(form.price) <= 0) errs.push("Price must be positive");
        break;
      case 3:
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
        router.push("/profile");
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
            router.push("/profile");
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
      const msg = error instanceof Error ? error.message : "Publishing failed";
      if (/phone number/i.test(msg)) {
        setNeedsPhoneNumber(true);
        setSubmitError(null);
      } else {
        setSubmitError(msg);
      }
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
            listingType={listingType}
            customCategory={form.custom_category}
            onCustomCategoryChange={handleCustomCategoryChange}
          />
        )}
        {step === 1 && (
          <DetailsStep
            form={form}
            updateField={updateField}
            categoryAttributes={categoryAttributes}
            selectedCategoryName={selectedCategory?.name ?? ""}
            listingType={listingType}
          />
        )}
        {step === 2 && (
          <PricingStep form={form} updateField={updateField} listingType={listingType} />
        )}
        {step === 3 && (
          <LocationStep
            counties={counties}
            selectedId={form.location_id}
            onSelect={(id) => updateField("location_id", id)}
            contactPreferences={form.contact_preferences}
            onContactChange={(prefs) => updateField("contact_preferences", prefs)}
            locality={form.locality}
            onLocalityChange={(value) => updateField("locality", value)}
          />
        )}
        {step === 4 && listingId && (
          <MediaUploader entityType="listing" entityId={listingId} />
        )}
        {step === 4 && !listingId && (
          <p className={styles.hint}>Save the draft first to upload media.</p>
        )}
        {step === 5 && (
          <PreviewStep
            form={form}
            categoryName={selectedCategory?.name ?? ""}
            counties={counties}
            listingType={listingType}
          />
        )}
      </div>

      {errors.length > 0 && (
        <div className={styles.errors}>
          {errors.map((e) => (
            <span key={e} className={styles.errorText}>{e}</span>
          ))}
        </div>
      )}
      {needsPhoneNumber && (
        <PhoneNumberPrompt
          listingId={listingId ?? undefined}
          onSaved={() => {
            setNeedsPhoneNumber(false);
            submitListing();
          }}
        />
      )}
      {submitError && !needsPhoneNumber && <span className={styles.errorText}>{submitError}</span>}

      <div className={styles.actions}>
        {step > 0 && (
          <Button variant="ghost" size="md" onClick={prevStep}>
            Back
          </Button>
        )}
        {step < STEPS.length - 1 ? (
          <Button variant="primary" size="md" onClick={nextStep} disabled={saving} loading={saving}>
            Continue
          </Button>
        ) : (
          <Button
            variant="primary"
            size="md"
            onClick={submitListing}
            disabled={saving || publishing}
            loading={publishing}
          >
            {publishing
              ? paymentStatus === "pending" ? "Check your phone for the M-Pesa prompt…"
              : paymentStatus === "timeout" ? "Payment timed out"
              : "Processing…"
              : "Confirm and pay"}
          </Button>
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
  listingType: ListingType;
  customCategory: string;
  onCustomCategoryChange: (value: string) => void;
};

function CategoryStep({ categoryTree, selectedId, onSelect, listingType, customCategory, onCustomCategoryChange }: CategoryStepProps) {
  const [expanded, setExpanded] = useState<string | null>(null);
  const categoryListingType = listingType === "institutional" ? "finance" : listingType;
  const filteredTree = categoryTree
    .filter((cat) => cat.listing_type === categoryListingType)
    .map((cat) => ({
      ...cat,
      subcategories: cat.subcategories.filter((sub) => sub.listing_type === categoryListingType),
    }));
  return (
    <div className={styles.stepContent}>
      <h2 className={styles.stepTitle}>Select a category</h2>
      <div className={styles.categoryGrid}>
        {filteredTree.map((cat) => (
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
      <fieldset className={styles.fieldset}>
        <legend className={styles.legend}>Or enter a custom category</legend>
        <p className={styles.hint}>Can&apos;t find what you&apos;re looking for? Type your own category name.</p>
        <input
          className={styles.input}
          type="text"
          value={customCategory}
          onChange={(e) => onCustomCategoryChange(e.target.value)}
          placeholder="e.g. Indigenous vegetables, Beekeeping equipment"
        />
      </fieldset>
    </div>
  );
}

type TypeSpecificFieldConfig = {
  key: string;
  label: string;
  type: "text" | "date" | "select";
  required?: boolean;
  hint?: string;
  options?: string[];
};

const TYPE_FIELDS: Record<ListingType, TypeSpecificFieldConfig[]> = {
  produce: [
    { key: "harvest_date", label: "Harvest date", type: "date", hint: "When was this produce harvested?" },
    { key: "organic_certification", label: "Organic certification", type: "select", options: ["None", "Organic", "In conversion", "Certified organic"] },
  ],
  products: [
    { key: "brand", label: "Brand", type: "text" },
    { key: "model", label: "Model", type: "text" },
    { key: "warranty", label: "Warranty", type: "text", hint: "e.g. 12 months, 2 years" },
  ],
  services: [
    { key: "pricing_model", label: "Pricing model", type: "select", options: ["Fixed", "Hourly", "Per day", "Per project", "Negotiable"] },
    { key: "service_area", label: "Service area", type: "text", hint: "Counties or regions you serve" },
    { key: "availability_schedule", label: "Availability", type: "text", hint: "e.g. Mon-Fri 8am-5pm" },
  ],
  institutional: [
    { key: "offering_type", label: "Offering type", type: "select", options: ["Loan", "Savings", "Insurance", "Grant", "Credit"] },
    { key: "amount_range", label: "Amount range (KES)", type: "text", hint: "e.g. 10,000 - 500,000" },
    { key: "interest_rate", label: "Interest rate", type: "text", hint: "e.g. 12% p.a." },
    { key: "application_method", label: "Application method", type: "select", options: ["Online", "In-person", "Phone", "Mixed"] },
  ],
};

type TypeSpecificFieldsProps = {
  listingType: ListingType;
  values: Record<string, string>;
  onChange: (values: Record<string, string>) => void;
};

function TypeSpecificFields({ listingType, values, onChange }: TypeSpecificFieldsProps) {
  const fields = TYPE_FIELDS[listingType];
  if (fields.length === 0) return null;

  return (
    <fieldset className={styles.fieldset}>
      <legend className={styles.legend}>Type-specific details</legend>
      {fields.map((field) => (
        <FormField key={field.key} label={field.label} required={field.required} hint={field.hint}>
          {field.type === "select" ? (
            <select
              className={styles.select}
              value={values[field.key] ?? ""}
              onChange={(e) => onChange({ ...values, [field.key]: e.target.value })}
            >
              <option value="" disabled>Select...</option>
              {field.options?.map((opt) => (
                <option key={opt} value={opt}>{opt}</option>
              ))}
            </select>
          ) : (
            <input
              className={styles.input}
              type={field.type}
              value={values[field.key] ?? ""}
              onChange={(e) => onChange({ ...values, [field.key]: e.target.value })}
            />
          )}
        </FormField>
      ))}
    </fieldset>
  );
}

type DetailsStepProps = {
  form: FormData;
  updateField: <K extends keyof FormData>(key: K, value: FormData[K]) => void;
  categoryAttributes: CategoryAttribute[];
  selectedCategoryName: string;
  listingType: ListingType;
};

function DetailsStep({ form, updateField, categoryAttributes, selectedCategoryName, listingType }: DetailsStepProps) {
  return (
    <div className={styles.stepContent}>
      <h2 className={styles.stepTitle}>Product details</h2>
      {selectedCategoryName && (
        <p className={styles.hint}>Category: {selectedCategoryName}</p>
      )}
      <FormField label="Title" required>
        <input
          className={styles.input}
          type="text"
          value={form.title}
          onChange={(e) => updateField("title", e.target.value)}
          placeholder="e.g. Grade A Maize, 90kg bags"
        />
      </FormField>
      <FormField label="Description">
        <textarea
          className={styles.textarea}
          rows={4}
          value={form.description}
          onChange={(e) => updateField("description", e.target.value)}
          placeholder="Describe your product — quality, origin, availability..."
        />
      </FormField>
      <FormField label="Condition">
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
      </FormField>
      <TypeSpecificFields
        listingType={listingType}
        values={form.type_specific}
        onChange={(values) => updateField("type_specific", values)}
      />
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
  listingType: ListingType;
};

function PricingStep({ form, updateField, listingType }: PricingStepProps) {
  const quoteAllowed = listingType === "services" || listingType === "institutional";
  return (
    <div className={styles.stepContent}>
      <h2 className={styles.stepTitle}>Pricing & quantity</h2>
      {quoteAllowed && (
        <div className={styles.fieldRow}>
          <label className={styles.field}>
            <span className={styles.label}>Price type</span>
            <select
              className={styles.select}
              value={form.price_type}
              onChange={(e) => updateField("price_type", e.target.value as "fixed" | "quote")}
            >
              <option value="fixed">Fixed Price</option>
              <option value="quote">Request Quote</option>
            </select>
          </label>
        </div>
      )}
      {form.price_type === "fixed" && (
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
      )}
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
  contactPreferences: { telephone: boolean; whatsapp: boolean };
  onContactChange: (prefs: { telephone: boolean; whatsapp: boolean }) => void;
  locality: string;
  onLocalityChange: (value: string) => void;
};

function LocationStep({ counties, selectedId, onSelect, contactPreferences, onContactChange, locality, onLocalityChange }: LocationStepProps) {
  const [localities, setLocalities] = useState<GeographicalEntity[]>([]);
  const [loadingLocalities, setLoadingLocalities] = useState(false);

  useEffect(() => {
    if (!selectedId) {
      setLocalities([]);
      return;
    }
    setLoadingLocalities(true);
    fetch(`/api/geo-entities?entity_type=locality&parent_id=${selectedId}`)
      .then((res) => (res.ok ? res.json() : { entities: [] }))
      .then((data: { entities: GeographicalEntity[] }) => setLocalities(data.entities ?? []))
      .catch(() => setLocalities([]))
      .finally(() => setLoadingLocalities(false));
  }, [selectedId]);

  return (
    <div className={styles.stepContent}>
      <h2 className={styles.stepTitle}>Location & contact</h2>
      <label className={styles.field}>
        <span className={styles.label}>County</span>
        <select
          className={styles.select}
          value={selectedId}
          onChange={(e) => {
            onSelect(e.target.value);
            onLocalityChange("");
          }}
        >
          <option value="" disabled>Select county</option>
          {counties.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
      </label>
      {selectedId && (
        <label className={styles.field}>
          <span className={styles.label}>Locality (optional)</span>
          <select
            className={styles.select}
            value={locality}
            onChange={(e) => onLocalityChange(e.target.value)}
            disabled={loadingLocalities}
          >
            <option value="">Select locality</option>
            {localities.map((loc) => (
              <option key={loc.id} value={loc.id}>{loc.name}</option>
            ))}
          </select>
        </label>
      )}
      <fieldset className={styles.fieldset}>
        <legend className={styles.legend}>Contact preferences</legend>
        <p className={styles.hint}>Choose how buyers can contact you.</p>
        <label className={styles.checkboxLabel}>
          <input
            type="checkbox"
            checked={contactPreferences.telephone}
            onChange={(e) => onContactChange({ ...contactPreferences, telephone: e.target.checked })}
          />
          <span>Allow phone calls</span>
        </label>
        <label className={styles.checkboxLabel}>
          <input
            type="checkbox"
            checked={contactPreferences.whatsapp}
            onChange={(e) => onContactChange({ ...contactPreferences, whatsapp: e.target.checked })}
          />
          <span>Allow WhatsApp messages</span>
        </label>
      </fieldset>
    </div>
  );
}

type PreviewStepProps = {
  form: FormData;
  categoryName: string;
  counties: County[];
  listingType: ListingType;
};

function PreviewStep({ form, categoryName, counties, listingType }: PreviewStepProps) {
  const county = counties.find((c) => c.id === form.location_id);

  const previewListing: DispatchableListing = {
    id: "preview",
    slug: "preview",
    title: form.title || "Untitled listing",
    price: parseFloat(form.price) || 0,
    price_unit: form.price_unit || null,
    category_id: form.category_id,
    category_name: categoryName,
    category_slug: "",
    county_name: county?.name ?? null,
    locality: null,
    seller_type: "individual_seller",
    seller_profile_id: "",
    is_featured: false,
    primary_image_url: null,
    condition: form.condition,
    created_at: new Date().toISOString(),
    card_type: listingType,
    verification_status: "unverified",
    quantity_available: form.quantity_available ? parseFloat(form.quantity_available) : null,
    quantity_unit: form.quantity_unit || null,
  } as DispatchableListing;

  return (
    <div className={styles.stepContent}>
      <h2 className={styles.stepTitle}>Preview</h2>
      <div className={styles.previewCardWrapper}>
        <ListingCardDispatcher listing={previewListing} />
      </div>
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