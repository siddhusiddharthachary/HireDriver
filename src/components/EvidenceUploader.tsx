"use client";

import { ChangeEvent, useState } from "react";
import { ALLOWED_DOCUMENT_TYPES, INCIDENT_EVIDENCE_BUCKET, MAX_FILE_SIZE_BYTES } from "@/lib/constants";
import { createClient } from "@/lib/supabase/client";
import { safeFileExtension } from "@/lib/utils";

export function EvidenceUploader({ paths, onChange, maxFiles = 5 }: { paths: string[]; onChange: (paths: string[]) => void; maxFiles?: number }) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  async function upload(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []) as File[];
    if (!files.length) return;
    setError("");
    if (paths.length + files.length > maxFiles) {
      setError(`Upload at most ${maxFiles} evidence files.`);
      return;
    }
    for (const file of files) {
      if (file.size > MAX_FILE_SIZE_BYTES) {
        setError(`${file.name} exceeds 5 MB.`);
        return;
      }
      if (!(ALLOWED_DOCUMENT_TYPES as readonly string[]).includes(file.type)) {
        setError(`${file.name} is not an accepted image or PDF.`);
        return;
      }
    }

    setUploading(true);
    try {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Sign in before uploading evidence.");
      const uploaded: string[] = [];
      for (const file of files) {
        const extension = safeFileExtension(file.type);
        const path = `${user.id}/evidence-${crypto.randomUUID()}.${extension}`;
        const { error: uploadError } = await supabase.storage.from(INCIDENT_EVIDENCE_BUCKET).upload(path, file, {
          contentType: file.type,
          cacheControl: "3600",
          upsert: false,
        });
        if (uploadError) throw uploadError;
        uploaded.push(path);
      }
      onChange([...paths, ...uploaded]);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Evidence upload failed.");
    } finally {
      setUploading(false);
      event.target.value = "";
    }
  }

  return (
    <div className="evidence-uploader">
      <label className="button button-secondary button-small">
        {uploading ? "Uploading…" : "Add evidence"}
        <input type="file" multiple accept="image/jpeg,image/png,image/webp,application/pdf" onChange={upload} disabled={uploading || paths.length >= maxFiles} hidden />
      </label>
      <span>{paths.length}/{maxFiles} files uploaded</span>
      {paths.length > 0 && <button type="button" className="text-button" onClick={() => onChange([])}>Clear uploads</button>}
      {error && <small className="field-error">{error}</small>}
    </div>
  );
}
