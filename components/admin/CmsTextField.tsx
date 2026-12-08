"use client";

import { useState, useEffect } from "react";
import { apiFetch } from "@/lib/api";
import { CmsSectionType } from "@/lib/enums";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Loader2, Check } from "lucide-react";

interface CmsTextFieldProps {
  cmsKey: string;
  section: string;
  label: string;
  initialValue: string;
  multiline?: boolean;
  placeholder?: string;
  helperText?: string;
}

export function CmsTextField({
  cmsKey,
  section,
  label,
  initialValue,
  multiline = true,
  placeholder,
  helperText,
}: CmsTextFieldProps) {
  const [value, setValue] = useState(initialValue);
  useEffect(() => setValue(initialValue), [initialValue]);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSave() {
    setSaving(true);
    setError(null);
    try {
      await apiFetch("/api/admin/cms", {
        method: "PUT",
        body: JSON.stringify({
          key: cmsKey,
          section,
          type: CmsSectionType.TEXT,
          label,
          textValue: value,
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
    <div className="space-y-2">
      <Label>{label}</Label>
      <Textarea
        value={value}
        onChange={(e) => setValue(e.target.value)}
        rows={multiline ? 4 : 1}
        placeholder={placeholder}
        className="resize-y"
      />
      {helperText && <p className="text-xs text-muted-foreground">{helperText}</p>}
      <div className="flex items-center gap-3">
        <Button size="sm" onClick={handleSave} disabled={saving}>
          {saving ? <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" /> : null}
          Save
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
