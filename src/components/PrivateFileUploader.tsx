"use client";

import { ChangeEvent, useState } from "react";
import { ALLOWED_DOCUMENT_TYPES, MAX_FILE_SIZE_BYTES } from "@/lib/constants";
import { createClient } from "@/lib/supabase/client";
import { safeFileExtension } from "@/lib/utils";

export function PrivateFileUploader({
  bucket,
  kind,
  label,
  existingPath,
  onUploaded,
}: {
  bucket: string;
  kind: string;
  label: string;
  existingPath?: string | null;
  onUploaded: (path: string) => void;
}) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [fileName, setFileName] = useState(existingPath?.split("/").pop() ?? "");

  async function upload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setError("");
    if (file.size > MAX_FILE_SIZE_BYTES) {
      setError("The file must be 5 MB or smaller.");
      return;
    }
    if (!(ALLOWED_DOCUMENT_TYPES as readonly string[]).includes(file.type)) {
      setError("Use JPG, PNG, WebP, or PDF.");
      return;
    }

    setUploading(true);
    try {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Sign in before uploading.");
      const extension = safeFileExtension(file.type);
      const path = `${user.id}/${kind}-${crypto.randomUUID()}.${extension}`;
      const { error: uploadError } = await supabase.storage.from(bucket).upload(path, file, {
        cacheControl: "3600",
        contentType: file.type,
        upsert: false,
      });
      if (uploadError) throw uploadError;
      setFileName(file.name);
      onUploaded(path);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Upload failed.");
    } finally {
      setUploading(false);
      event.target.value = "";
    }
  }

  return (
    <label className="upload-box compact-upload">
      <strong>{label}</strong>
      <span>{fileName ? `Uploaded: ${fileName}` : "JPG, PNG, WebP, or PDF — maximum 5 MB"}</span>
      <input type="file" accept="image/jpeg,image/png,image/webp,application/pdf" onChange={upload} disabled={uploading} />
      <span className="button button-secondary button-small">{uploading ? "Uploading…" : existingPath ? "Replace file" : "Choose file"}</span>
      {error && <small className="field-error">{error}</small>}
    </label>
  );
}
