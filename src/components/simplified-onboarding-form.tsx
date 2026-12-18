"use client";

import { useState, useEffect, useCallback } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { Camera, Loader2 } from "lucide-react";
import { simplifiedOnboardingSchema, type SimplifiedOnboardingInput } from "@/schemas/unified-profile.schema";
import type { County } from "@/types/auth.types";
import type { GeoHierarchyNode } from "@/types/geo.types";
import styles from "./simplified-onboarding-form.module.css";

type SimplifiedOnboardingFormProps = {
  defaultPhone?: string | null;
  defaultFirstName?: string | null;
  defaultLastName?: string | null;
  counties: County[];
  geoCounties: GeoHierarchyNode[];
};

type GeoChild = {
  id: string;
  name: string;
  entity_type: string;
};

export function SimplifiedOnboardingForm({
  defaultPhone,
  defaultFirstName,
  defaultLastName,
  counties,
  geoCounties,
}: SimplifiedOnboardingFormProps) {
  const router = useRouter();
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [photoUploading, setPhotoUploading] = useState(false);
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [subcounties, setSubcounties] = useState<GeoChild[]>([]);
  const [loadingSubcounties, setLoadingSubcounties] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<SimplifiedOnboardingInput>({
    resolver: zodResolver(simplifiedOnboardingSchema),
    defaultValues: {
      first_name: defaultFirstName ?? "",
      last_name: defaultLastName ?? "",
      profile_image_url: "",
      phone_number: defaultPhone ?? "",
      county_id: "",
      geo_entity_id: null,
      locality: null,
      agricultural_operating_location: null,
      profile_description: null,
      whatsapp_number: null,
      alternative_contact_number: null,
      preferred_language: null,
    },
  });

  const selectedCountyId = watch("county_id");

  const fetchSubcounties = useCallback(async (countyName: string) => {
    const geoCounty = geoCounties.find(
      (g) => g.name.toLowerCase() === countyName.toLowerCase(),
    );
    if (!geoCounty) {
      setSubcounties([]);
      return;
    }
    setLoadingSubcounties(true);
    try {
      const response = await fetch(`/api/geo/hierarchy?parent_id=${geoCounty.id}`);
      if (!response.ok) {
        setSubcounties([]);
        return;
      }
      const data = await response.json();
      const children = (data.data ?? []) as GeoChild[];
      setSubcounties(children);
    } catch {
      setSubcounties([]);
    } finally {
      setLoadingSubcounties(false);
    }
  }, [geoCounties]);

  useEffect(() => {
    setValue("geo_entity_id", null);
    setSubcounties([]);
    if (!selectedCountyId) return;
    const county = counties.find((c) => c.id === selectedCountyId);
    if (county) {
      fetchSubcounties(county.name);
    }
  }, [selectedCountyId, counties, fetchSubcounties, setValue]);

  function handleSubcountyChange(event: React.ChangeEvent<HTMLSelectElement>) {
    const selectedId = event.target.value;
    if (!selectedId) {
      setValue("geo_entity_id", null);
      return;
    }
    const selected = subcounties.find((s) => s.id === selectedId);
    setValue("geo_entity_id", selectedId);
    setValue("locality", selected?.name ?? null);
  }

  async function handlePhotoChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    setPhotoUploading(true);
    setSubmitError(null);

    try {
      const previewUrl = URL.createObjectURL(file);
      setPhotoPreview(previewUrl);

      const uploadUrlResponse = await fetch("/api/profile/image/upload-url", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          filename: file.name,
          mime_type: file.type,
          size_bytes: file.size,
        }),
      });

      if (!uploadUrlResponse.ok) {
        const errData = await uploadUrlResponse.json().catch(() => ({}));
        throw new Error(errData.error ?? "Failed to get upload URL");
      }

      const uploadUrlData = await uploadUrlResponse.json();
      const { uploadUrl, storagePath } = uploadUrlData;

      const uploadResponse = await fetch(uploadUrl, {
        method: "PUT",
        body: file,
      });

      if (!uploadResponse.ok) {
        throw new Error("Failed to upload photo");
      }

      const confirmResponse = await fetch("/api/profile/image/confirm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ storagePath }),
      });

      if (!confirmResponse.ok) {
        const errData = await confirmResponse.json().catch(() => ({}));
        throw new Error(errData.error ?? "Failed to confirm upload");
      }

      const confirmData = await confirmResponse.json();
      const finalUrl = confirmData.profileImageUrl ?? confirmData.publicUrl;
      setPhotoUrl(finalUrl);
      setValue("profile_image_url", finalUrl);
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : "Photo upload failed");
      setPhotoPreview(null);
      setPhotoUrl(null);
    } finally {
      setPhotoUploading(false);
    }
  }

  async function onSubmit(values: SimplifiedOnboardingInput) {
    setSubmitError(null);
    if (!photoUrl) {
      setSubmitError("A profile photograph is required to complete your profile");
      return;
    }
    try {
      const response = await fetch("/api/onboarding/simplified", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.error ?? "Failed to complete onboarding");
      }

      router.push("/");
      router.refresh();
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : "Something went wrong");
    }
  }

  return (
    <form className={styles.form} onSubmit={handleSubmit(onSubmit)} noValidate>
      <div className={styles.field}>
        <label className={styles.label} htmlFor="first_name">
          First name <span className={styles.required}>*</span>
        </label>
        <input
          id="first_name"
          className={styles.input}
          type="text"
          maxLength={100}
          {...register("first_name")}
        />
        {errors.first_name && <span className={styles.error}>{errors.first_name.message}</span>}
      </div>

      <div className={styles.field}>
        <label className={styles.label} htmlFor="last_name">
          Last name <span className={styles.required}>*</span>
        </label>
        <input
          id="last_name"
          className={styles.input}
          type="text"
          maxLength={100}
          {...register("last_name")}
        />
        {errors.last_name && <span className={styles.error}>{errors.last_name.message}</span>}
      </div>

      <div className={styles.field}>
        <label className={styles.label} htmlFor="photo">
          Profile photograph <span className={styles.required}>*</span>
        </label>
        <div className={styles.photoUpload}>
          {photoPreview ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={photoPreview} alt="Profile preview" className={styles.photoPreview} />
          ) : (
            <div className={styles.photoPlaceholder}>
              <Camera size={32} />
              <span>No photo selected</span>
            </div>
          )}
          <input
            id="photo"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handlePhotoChange}
            disabled={photoUploading}
            className={styles.fileInput}
          />
          {photoUploading && <span className={styles.optional}><Loader2 size={16} className={styles.spinner} /> Uploading...</span>}
          {photoUrl && !photoUploading && <span className={styles.successText}>Photo uploaded</span>}
        </div>
        {!photoUrl && !photoUploading && (
          <span className={styles.error}>A profile photograph is required</span>
        )}
      </div>

      <div className={styles.field}>
        <label className={styles.label} htmlFor="phone_number">
          Phone number <span className={styles.required}>*</span>
        </label>
        <input
          id="phone_number"
          className={styles.input}
          type="tel"
          maxLength={20}
          placeholder="e.g. 0712345678"
          {...register("phone_number")}
        />
        {errors.phone_number && <span className={styles.error}>{errors.phone_number.message}</span>}
      </div>

      <div className={styles.field}>
        <label className={styles.label} htmlFor="county_id">
          County <span className={styles.required}>*</span>
        </label>
        <select id="county_id" className={styles.select} {...register("county_id")}>
          <option value="">Select your county</option>
          {counties.map((county) => (
            <option key={county.id} value={county.id}>
              {county.name}
            </option>
          ))}
        </select>
        {errors.county_id && <span className={styles.error}>{errors.county_id.message}</span>}
      </div>

      {subcounties.length > 0 && (
        <div className={styles.field}>
          <label className={styles.label} htmlFor="subcounty">
            Sub-county / Ward <span className={styles.optional}>(optional)</span>
          </label>
          <select
            id="subcounty"
            className={styles.select}
            defaultValue=""
            onChange={handleSubcountyChange}
          >
            <option value="">Select your sub-county / ward</option>
            {subcounties.map((sub) => (
              <option key={sub.id} value={sub.id}>
                {sub.name}
              </option>
            ))}
          </select>
          {loadingSubcounties && <span className={styles.optional}>Loading…</span>}
        </div>
      )}

      {subcounties.length === 0 && !loadingSubcounties && selectedCountyId && (
        <div className={styles.field}>
          <label className={styles.label} htmlFor="locality">
            Town / Locality <span className={styles.optional}>(optional)</span>
          </label>
          <input
            id="locality"
            className={styles.input}
            type="text"
            maxLength={200}
            {...register("locality")}
          />
          {errors.locality && <span className={styles.error}>{errors.locality.message}</span>}
        </div>
      )}

      <div className={styles.field}>
        <label className={styles.label} htmlFor="agricultural_operating_location">
          Agricultural operating location <span className={styles.optional}>(optional)</span>
        </label>
        <input
          id="agricultural_operating_location"
          className={styles.input}
          type="text"
          maxLength={200}
          placeholder="e.g. Farm name, ranch, business premises..."
          {...register("agricultural_operating_location")}
        />
      </div>

      <div className={styles.field}>
        <label className={styles.label} htmlFor="profile_description">
          About you <span className={styles.optional}>(optional)</span>
        </label>
        <textarea
          id="profile_description"
          className={styles.textarea}
          maxLength={2000}
          rows={4}
          {...register("profile_description")}
        />
        {errors.profile_description && (
          <span className={styles.error}>{errors.profile_description.message}</span>
        )}
      </div>

      <div className={styles.field}>
        <label className={styles.label} htmlFor="whatsapp_number">
          WhatsApp number <span className={styles.optional}>(optional)</span>
        </label>
        <input
          id="whatsapp_number"
          className={styles.input}
          type="tel"
          maxLength={20}
          {...register("whatsapp_number")}
        />
      </div>

      <div className={styles.field}>
        <label className={styles.label} htmlFor="alternative_contact_number">
          Alternative contact number <span className={styles.optional}>(optional)</span>
        </label>
        <input
          id="alternative_contact_number"
          className={styles.input}
          type="tel"
          maxLength={20}
          {...register("alternative_contact_number")}
        />
      </div>

      <div className={styles.field}>
        <label className={styles.label} htmlFor="preferred_language">
          Preferred language <span className={styles.optional}>(optional)</span>
        </label>
        <select id="preferred_language" className={styles.select} {...register("preferred_language")}>
          <option value="">Select language</option>
          <option value="en">English</option>
          <option value="sw">Kiswahili</option>
        </select>
      </div>

      {submitError && <div className={styles.submitError}>{submitError}</div>}

      <button
        type="submit"
        className={styles.submit}
        disabled={isSubmitting || photoUploading || !photoUrl}
      >
        {isSubmitting ? "Saving..." : "Complete Profile"}
      </button>
    </form>
  );
}