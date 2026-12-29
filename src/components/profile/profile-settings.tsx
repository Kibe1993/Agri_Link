"use client";

import { useState, useRef } from "react";

import { useClerk } from "@clerk/nextjs";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { profileSettingsSchema, type ProfileSettingsInput } from "@/schemas/unified-profile.schema";
import type { Profile } from "@/types/auth.types";
import type { ActivityLabel } from "@/types/unified-profile.types";
import { ActivityMultiSelect } from "@/components/activity-multi-select";
import { NotificationPreferences } from "@/components/profile/notification-preferences";
import styles from "./profile-settings.module.css";

export function ProfileSettings({ profile }: { profile: Profile }) {

  const { signOut } = useClerk();
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitOk, setSubmitOk] = useState(false);
  const [activities, setActivities] = useState<ActivityLabel[]>([]);
  const [profileImageUrl, setProfileImageUrl] = useState<string | null>(profile.profile_image_url);
  const [imageUploading, setImageUploading] = useState(false);
  const [imageError, setImageError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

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
      const formData = new FormData();
      formData.append("file", file);

      const uploadResponse = await fetch("/api/profile/image/upload", {
        method: "POST",
        body: formData,
      });
      if (!uploadResponse.ok) {
        const data = await uploadResponse.json().catch(() => ({}));
        throw new Error(data.error ?? "Failed to upload image");
      }

      const result = await uploadResponse.json() as { profileImageUrl: string };
      setProfileImageUrl(result.profileImageUrl);
    } catch (error) {
      setImageError(error instanceof Error ? error.message : "Image upload failed");
    } finally {
      setImageUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  async function handleDeleteAccount() {
    setDeleteError(null);
    setIsDeleting(true);
    try {
      const response = await fetch("/api/account/delete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirm: "DELETE" }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data.error ?? "Failed to delete account");
      }
      await signOut({ redirectUrl: "/" });
    } catch (error) {
      setDeleteError(error instanceof Error ? error.message : "Account deletion failed");
      setIsDeleting(false);
      setDeleteConfirmOpen(false);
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
          {errors.full_name && <span className={styles.error}>{errors.full_name.message}</span>}
        </div>
        <div className={styles.field}>
          <label className={styles.label} htmlFor="username">Username</label>
          <input id="username" className={styles.input} type="text" {...register("username")} />
          {errors.username && <span className={styles.error}>{errors.username.message}</span>}
        </div>
        <div className={styles.field}>
          <label className={styles.label} htmlFor="profile_description">About you</label>
          <textarea id="profile_description" className={styles.textarea} rows={4} {...register("profile_description")} />
          {errors.profile_description && <span className={styles.error}>{errors.profile_description.message}</span>}
        </div>
        <div className={styles.field}>
          <label className={styles.label} htmlFor="phone_number">Phone</label>
          <input id="phone_number" className={styles.input} type="tel" {...register("phone_number")} />
          {errors.phone_number && <span className={styles.error}>{errors.phone_number.message}</span>}
        </div>
        <div className={styles.field}>
          <label className={styles.label} htmlFor="email">Email</label>
          <input id="email" className={styles.input} type="email" {...register("email")} />
          {errors.email && <span className={styles.error}>{errors.email.message}</span>}
        </div>
        <div className={styles.field}>
          <label className={styles.label} htmlFor="locality">Locality</label>
          <input id="locality" className={styles.input} type="text" {...register("locality")} />
          {errors.locality && <span className={styles.error}>{errors.locality.message}</span>}
        </div>
        <ActivityMultiSelect value={activities} onChange={setActivities} optional />
        {submitError && <div className={styles.errorBanner}>{submitError}</div>}
        {submitOk && <div className={styles.successBanner}>Settings saved.</div>}
        <button type="submit" className={styles.submit} disabled={isSubmitting}>
          {isSubmitting ? "Saving..." : "Save changes"}
        </button>
      </form>

      {profile.username && <NotificationPreferences username={profile.username} />}

      <section className={styles.dangerZone}>
        <h2 className={styles.dangerTitle}>Danger zone</h2>
        <p className={styles.dangerText}>
          Deleting your account permanently removes all your data from Agrilink, including
          listings, profile information, and uploaded images. This action cannot be undone.
        </p>
        {!deleteConfirmOpen ? (
          <button
            type="button"
            className={styles.deleteButton}
            onClick={() => setDeleteConfirmOpen(true)}
          >
            Delete account
          </button>
        ) : (
          <div className={styles.deleteConfirm}>
            <p className={styles.deleteWarning}>Are you absolutely sure? This cannot be undone.</p>
            {deleteError && <div className={styles.errorBanner}>{deleteError}</div>}
            <div className={styles.deleteActions}>
              <button
                type="button"
                className={styles.cancelButton}
                onClick={() => { setDeleteConfirmOpen(false); setDeleteError(null); }}
                disabled={isDeleting}
              >
                Cancel
              </button>
              <button
                type="button"
                className={styles.confirmDeleteButton}
                onClick={handleDeleteAccount}
                disabled={isDeleting}
              >
                {isDeleting ? "Deleting..." : "Yes, delete my account"}
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}