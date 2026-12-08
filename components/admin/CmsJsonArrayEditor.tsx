"use client";

import { useState, useRef, useEffect } from "react";
import { apiFetch, uploadAsset } from "@/lib/api";
import { CmsSectionType } from "@/lib/enums";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { ImageFrame } from "@/components/client/ImageFrame";
import { Plus, Trash2, Loader2, Check, Upload } from "lucide-react";

export interface JsonFieldConfig {
  name: string;
  label: string;
  type: "text" | "textarea" | "image";
  placeholder?: string;
}

interface CmsJsonArrayEditorProps {
  cmsKey: string;
  section: string;
  label: string;
  fields: JsonFieldConfig[];
  initialItems: Record<string, string>[];
  itemLabel?: string; // e.g. "Achievement", "Leader", "Link"
}

/**
 * Generic editor for CmsContent rows of type JSON that hold a repeatable
 * array of objects — achievements grid, leadership messages, footer quick
 * links, and social handles all reuse this one component rather than
 * bespoke UIs per field group.
 */
export function CmsJsonArrayEditor({
  cmsKey,
  section,
  label,
  fields,
  initialItems,
  itemLabel = "Item",
}: CmsJsonArrayEditorProps) {
  const [items, setItems] = useState<Record<string, string>[]>(initialItems);
  useEffect(() => setItems(initialItems), [initialItems]);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function addItem() {
    const blank = Object.fromEntries(fields.map((f) => [f.name, ""]));
    setItems((prev) => [...prev, blank]);
  }

  function removeItem(idx: number) {
    setItems((prev) => prev.filter((_, i) => i !== idx));
  }

  function updateField(idx: number, fieldName: string, value: string) {
    setItems((prev) => prev.map((item, i) => (i === idx ? { ...item, [fieldName]: value } : item)));
  }

  async function handleSave() {
    setSaving(true);
    setError(null);
    try {
      await apiFetch("/api/admin/cms", {
        method: "PUT",
        body: JSON.stringify({
          key: cmsKey,
          section,
          type: CmsSectionType.JSON,
          label,
          jsonValue: items,
        }),
      });
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-4">
      <Label>{label}</Label>

      {items.length === 0 && <p className="text-sm text-muted-foreground">No entries yet. Add one below.</p>}

      <div className="space-y-4">
        {items.map((item, idx) => (
          <div key={idx} className="relative rounded-lg border border-border p-4">
            <button
              onClick={() => removeItem(idx)}
              className="absolute right-3 top-3 text-muted-foreground hover:text-destructive"
              title={`Remove ${itemLabel}`}
            >
              <Trash2 className="h-4 w-4" />
            </button>
            <div className="grid gap-3 pr-8 sm:grid-cols-2">
              {fields.map((field) => (
                <div key={field.name} className={field.type === "textarea" ? "sm:col-span-2" : ""}>
                  <Label className="text-xs text-muted-foreground">{field.label}</Label>
                  {field.type === "textarea" ? (
                    <Textarea
                      rows={2}
                      placeholder={field.placeholder}
                      value={item[field.name] ?? ""}
                      onChange={(e) => updateField(idx, field.name, e.target.value)}
                    />
                  ) : field.type === "image" ? (
                    <ImageItemUploader
                      value={item[field.name] ?? ""}
                      onChange={(url) => updateField(idx, field.name, url)}
                    />
                  ) : (
                    <Input
                      placeholder={field.placeholder}
                      value={item[field.name] ?? ""}
                      onChange={(e) => updateField(idx, field.name, e.target.value)}
                    />
                  )}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="flex items-center gap-3">
        <Button variant="outline" size="sm" onClick={addItem}>
          <Plus className="mr-2 h-3.5 w-3.5" /> Add {itemLabel}
        </Button>
        <Button size="sm" onClick={handleSave} disabled={saving}>
          {saving ? <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" /> : null}
          Save {label}
        </Button>
        {saved && (
          <span className="flex items-center gap-1 text-xs text-accent">
            <Check className="h-3.5 w-3.5" /> Saved
          </span>
        )}
        {error && <span className="text-xs text-destructive">{error}</span>}
      </div>
    </div>
  );
}

/** Small inline image uploader used for "image"-type fields within a JSON array item (e.g. a leader's photo). */
function ImageItemUploader({ value, onChange }: { value: string; onChange: (url: string) => void }) {
  const [uploading, setUploading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const { url } = await uploadAsset(file, "cms");
      onChange(url);
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  return (
    <div className="flex items-center gap-2">
      <ImageFrame src={value || null} alt="" ratio="square" fit="cover" className="h-16 w-16 shrink-0" />
      <input ref={inputRef} type="file" accept="image/*" onChange={handleFile} className="hidden" id={`img-${Math.random()}`} />
      <Button type="button" size="sm" variant="outline" disabled={uploading} onClick={() => inputRef.current?.click()}>
        {uploading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
      </Button>
    </div>
  );
}
