"use client";

import { useState, useRef, useEffect } from "react";
import { apiFetch, uploadAsset } from "@/lib/api";
import { CmsSectionType } from "@/lib/enums";
import { ImageFrame } from "@/components/client/ImageFrame";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Loader2, Upload, X } from "lucide-react";

interface CmsImageFieldProps {
  cmsKey: string;
  section: string;
  label: string;
  initialUrl: string | null;
  ratio?: "square" | "video" | "wide";
}

export function CmsImageField({ cmsKey, section, label, initialUrl, ratio = "video" }: CmsImageFieldProps) {
  const [url, setUrl] = useState<string | null>(initialUrl);
  useEffect(() => setUrl(initialUrl), [initialUrl]);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    setError(null);
    try {
      const { url: uploadedUrl } = await uploadAsset(file, "cms");
      await apiFetch("/api/admin/cms", {
        method: "PUT",
        body: JSON.stringify({
          key: cmsKey,
          section,
          type: CmsSectionType.IMAGE,
          label,
          imageUrl: uploadedUrl,
        }),
      });
      setUrl(uploadedUrl);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  async function handleRemove() {
    setUploading(true);
    try {
      await apiFetch("/api/admin/cms", {
        method: "PUT",
        body: JSON.stringify({
          key: cmsKey,
          section,
          type: CmsSectionType.IMAGE,
          label,
          imageUrl: null,
        }),
      });
      setUrl(null);
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="space-y-2">
      <Label>{label}</Label>
      <ImageFrame src={url} alt={label} ratio={ratio} fit="cover" className="max-w-md" />
      <div className="flex items-center gap-3">
        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/avif"
          onChange={handleFileChange}
          className="hidden"
          id={`upload-${cmsKey}`}
        />
        <Button size="sm" variant="outline" disabled={uploading} onClick={() => inputRef.current?.click()}>
          {uploading ? <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" /> : <Upload className="mr-2 h-3.5 w-3.5" />}
          {url ? "Replace Image" : "Upload Image"}
        </Button>
        {url && (
          <Button size="sm" variant="ghost" disabled={uploading} onClick={handleRemove}>
            <X className="mr-1 h-3.5 w-3.5" /> Remove
          </Button>
        )}
      </div>
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  );
}
