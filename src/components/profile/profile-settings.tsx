"use client";

import { useState, useRef } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { profileSettingsSchema, type ProfileSettingsInput } from "@/schemas/unified-profile.schema";
import type { Profile } from "@/types/auth.types";
import type { ActivityLabel } from "@/types/unified-profile.types";
import { ActivityMultiSelect } from "@/components/activity-multi-select";
import styles from "./profile-settings.module.css";

export function ProfileSettings({ profile }: { profile: Profile }) {
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitOk, setSubmitOk] = useState(false);
  const [activities, setActivities] = useState<ActivityLabel[]>([]);
  const [profileImageUrl, setProfileImageUrl] = useState<string | null>(profile.profile_image_url);
  const [imageUploading, setImageUploading] = useState(false);
  const [imageError, setImageError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<ProfileSettingsInput>({
    resolver: zodResolver(profileSettingsSchema),
    defaultValues: {
      full_name: profile.full_name ?? undefined,
      username: profile.username ?? undefined,
      profile_description: profile.profile_description ?? null,
      phone_number: profile.phone_number ?? null,
      email: profile.email ?? null,
      locality: profile.locality ?? null,
      county_id: profile.county_id ?? null,
    },
  });

  async function onSubmit(values: ProfileSettingsInput) {
    setSubmitError(null);
    setSubmitOk(false);
    try {
      const response = await fetch(`/api/profile/${profile.username}/settings`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...values, activities: activities.length > 0 ? activities : undefined }),
      });
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.error ?? "Failed to update settings");
      }
      setSubmitOk(true);
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : "Something went wrong");
    }
  }

  async function handleImageUpload(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    setImageUploading(true);
    setImageError(null);

    try {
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
        const data = await uploadUrlResponse.json().catch(() => ({}));
        throw new Error(data.error ?? "Failed to get upload URL");
      }

      const uploadParams = await uploadUrlResponse.json() as {
        uploadUrl: string;
        storagePath: string;
        signature: string;
        timestamp: number;
        apiKey: string;
        folder: string;
        publicId: string;
        uploadPreset: string;
      };

      const formData = new FormData();
      formData.append("file", file);
      formData.append("folder", uploadParams.folder);
      formData.append("public_id", uploadParams.publicId);
      formData.append("timestamp", String(uploadParams.timestamp));
      formData.append("upload_preset", uploadParams.uploadPreset);
      formData.append("signature", uploadParams.signature);
      formData.append("api_key", uploadParams.apiKey);

      const cloudinaryResponse = await fetch(uploadParams.uploadUrl, {
        method: "POST",
        body: formData,
      });
      if (!cloudinaryResponse.ok) {
        const text = await cloudinaryResponse.text().catch(() => "");
        throw new Error(`Cloudinary upload failed: ${text.slice(0, 200)}`);
      }

      const confirmResponse = await fetch("/api/profile/image/confirm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ storage_path: uploadParams.storagePath }),
      });
      if (!confirmResponse.ok) {
        const data = await confirmResponse.json().catch(() => ({}));
        throw new Error(data.error ?? "Failed to confirm upload");
      }

      const confirmResult = await confirmResponse.json() as { profileImageUrl: string };
      setProfileImageUrl(confirmResult.profileImageUrl);
    } catch (error) {
      setImageError(error instanceof Error ? error.message : "Image upload failed");
    } finally {
      setImageUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  return (
    <div className={styles.container}>
      <h1 className={styles.title}>Settings</h1>
      <div className={styles.field}>
        <label className={styles.label}>Profile image</label>
        {profileImageUrl && (
          <img src={profileImageUrl} alt="Profile" className={styles.profileImage} />
        )}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={handleImageUpload}
          disabled={imageUploading}
          className={styles.input}
        />
        {imageUploading && <span className={styles.error}>Uploading...</span>}
        {imageError && <span className={styles.error}>{imageError}</span>}
      </div>
      <form className={styles.form} onSubmit={handleSubmit(onSubmit)} noValidate>
        <div className={styles.field}>
          <label className={styles.label} htmlFor="full_name">Full name</label>
          <input id="full_name" className={styles.input} type="text" {...register("full_name")} />
        </div>
        <div className={styles.field}>
          <label className={styles.label} htmlFor="username">Username</label>
          <input id="username" className={styles.input} type="text" {...register("username")} />
          {errors.username && <span className={styles.error}>{errors.username.message}</span>}
        </div>
        <div className={styles.field}>
          <label className={styles.label} htmlFor="profile_description">About you</label>
          <textarea id="profile_description" className={styles.textarea} rows={4} {...register("profile_description")} />
        </div>
        <div className={styles.field}>
          <label className={styles.label} htmlFor="phone_number">Phone</label>
          <input id="phone_number" className={styles.input} type="tel" {...register("phone_number")} />
        </div>
        <div className={styles.field}>
          <label className={styles.label} htmlFor="email">Email</label>
          <input id="email" className={styles.input} type="email" {...register("email")} />
        </div>
        <div className={styles.field}>
          <label className={styles.label} htmlFor="locality">Locality</label>
          <input id="locality" className={styles.input} type="text" {...register("locality")} />
        </div>
        <ActivityMultiSelect value={activities} onChange={setActivities} optional />
        {submitError && <div className={styles.errorBanner}>{submitError}</div>}
        {submitOk && <div className={styles.successBanner}>Settings saved.</div>}
        <button type="submit" className={styles.submit} disabled={isSubmitting}>
          {isSubmitting ? "Saving..." : "Save changes"}
        </button>
      </form>
    </div>
  );
}