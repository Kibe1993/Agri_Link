"use client";

import { useEffect, useRef, useState } from "react";
import { Upload, X, FileText, Film, ImageIcon } from "lucide-react";
import { ALLOWED_MIME_TYPES, SIZE_LIMITS, COUNT_LIMITS } from "@/types/media.types";
import styles from "./listing-file-picker.module.css";

export type SelectedFile = {
  file: File;
  mediaType: "image" | "video" | "document";
  previewUrl?: string;
};

type ListingFilePickerProps = {
  files: SelectedFile[];
  onChange: (files: SelectedFile[]) => void;
  disabled?: boolean;
};

function classifyFile(file: File): "image" | "video" | "document" | null {
  if (ALLOWED_MIME_TYPES.image.includes(file.type)) return "image";
  if (ALLOWED_MIME_TYPES.video.includes(file.type)) return "video";
  if (ALLOWED_MIME_TYPES.document.includes(file.type)) return "document";
  return null;
}

export function ListingFilePicker({ files, onChange, disabled = false }: ListingFilePickerProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const filesRef = useRef(files);
  useEffect(() => {
    filesRef.current = files;
  }, [files]);

  useEffect(() => {
    return () => {
      for (const f of filesRef.current) {
        if (f.previewUrl) URL.revokeObjectURL(f.previewUrl);
      }
    };
  }, []);

  const imageCount = files.filter((f) => f.mediaType === "image").length;
  const videoCount = files.filter((f) => f.mediaType === "video").length;
  const docCount = files.filter((f) => f.mediaType === "document").length;

  function handleFileSelect(event: React.ChangeEvent<HTMLInputElement>) {
    const selected = event.target.files;
    if (!selected) return;
    setError(null);

    const newFiles: SelectedFile[] = [];
    for (const file of Array.from(selected)) {
      const mediaType = classifyFile(file);
      if (!mediaType) {
        setError(`"${file.name}" has an unsupported file type. Allowed: JPEG, PNG, WebP, MP4, WebM, PDF, DOC, DOCX, XLSX.`);
        continue;
      }
      if (file.size > SIZE_LIMITS[mediaType]) {
        const maxMB = SIZE_LIMITS[mediaType] / (1024 * 1024);
        setError(`"${file.name}" exceeds the ${maxMB}MB limit for ${mediaType}s.`);
        continue;
      }
      const currentCount = files.filter((f) => f.mediaType === mediaType).length + newFiles.filter((f) => f.mediaType === mediaType).length;
      if (currentCount >= COUNT_LIMITS[mediaType]) {
        setError(`Maximum ${COUNT_LIMITS[mediaType]} ${mediaType}${COUNT_LIMITS[mediaType] > 1 ? "s" : ""} allowed.`);
        continue;
      }
      const previewUrl = mediaType === "image" ? URL.createObjectURL(file) : undefined;
      newFiles.push({ file, mediaType, previewUrl });
    }

    if (newFiles.length > 0) {
      onChange([...files, ...newFiles]);
    }
    if (inputRef.current) inputRef.current.value = "";
  }

  function removeFile(index: number) {
    const file = files[index];
    if (file?.previewUrl) URL.revokeObjectURL(file.previewUrl);
    onChange(files.filter((_, i) => i !== index));
  }

  return (
    <div className={styles.container}>
      <label className={styles.label}>Photos, video & documents</label>
      <p className={styles.hint}>
        Up to {COUNT_LIMITS.image} images, {COUNT_LIMITS.video} video (max 60s), and {COUNT_LIMITS.document} documents (PDF, DOC, DOCX, XLSX).
      </p>

      <button
        type="button"
        className={styles.dropzone}
        onClick={() => inputRef.current?.click()}
        disabled={disabled}
        aria-disabled={disabled}
      >
        <Upload className={styles.uploadIcon} aria-hidden="true" />
        <span className={styles.dropzoneText}>{disabled ? "Upload in progress..." : "Click to select files"}</span>
        <span className={styles.dropzoneHint}>or drag and drop</span>
      </button>
      <input
        ref={inputRef}
        type="file"
        multiple
        accept=".jpg,.jpeg,.png,.webp,.mp4,.webm,.pdf,.doc,.docx,.xlsx"
        onChange={handleFileSelect}
        disabled={disabled}
        className={styles.hiddenInput}
      />

      {error && <span className={styles.error}>{error}</span>}

      {files.length > 0 && (
        <div className={styles.previewGrid}>
          {files.map((f, i) => (
            <div key={i} className={styles.previewItem} data-type={f.mediaType}>
              {f.previewUrl ? (
                <img src={f.previewUrl} alt={f.file.name} className={styles.previewImage} />
              ) : (
                <div className={styles.previewPlaceholder}>
                  {f.mediaType === "video" && <Film className={styles.previewIcon} />}
                  {f.mediaType === "document" && <FileText className={styles.previewIcon} />}
                  {!f.previewUrl && f.mediaType === "image" && <ImageIcon className={styles.previewIcon} />}
                </div>
              )}
              <button
                type="button"
                className={styles.removeButton}
                onClick={() => removeFile(i)}
                aria-label={`Remove ${f.file.name}`}
              >
                <X className={styles.removeIcon} />
              </button>
              <span className={styles.fileName}>{f.file.name}</span>
            </div>
          ))}
        </div>
      )}

      <div className={styles.counts}>
        <span className={imageCount >= COUNT_LIMITS.image ? styles.countMax : styles.countOk}>
          {imageCount}/{COUNT_LIMITS.image} images
        </span>
        <span className={videoCount >= COUNT_LIMITS.video ? styles.countMax : styles.countOk}>
          {videoCount}/{COUNT_LIMITS.video} video
        </span>
        <span className={docCount >= COUNT_LIMITS.document ? styles.countMax : styles.countOk}>
          {docCount}/{COUNT_LIMITS.document} docs
        </span>
      </div>
    </div>
  );
}