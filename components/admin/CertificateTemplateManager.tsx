"use client";

import { useRef, useState, useEffect } from "react";
import { CertificateType } from "@/lib/enums";
import { apiFetch, resolveAssetUrl } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Loader2, Upload, X } from "lucide-react";

const CERT_TYPE_LABELS: Record<CertificateType, string> = {
  BONAFIDE: "Bonafide Certificate",
  TRANSFER: "Transfer / Leaving Certificate",
  CHARACTER: "Character / Conduct Certificate",
};

export function CertificateTemplateManager({ initial }: { initial: Record<CertificateType, string | null> }) {
  const [urls, setUrls] = useState(initial);
  useEffect(() => setUrls(initial), [initial]);
  const [busy, setBusy] = useState<CertificateType | null>(null);
  const [error, setError] = useState<string | null>(null);
  const inputRefs = useRef<Partial<Record<CertificateType, HTMLInputElement | null>>>({});

  async function handleFile(type: CertificateType, e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(type);
    setError(null);
    try {
      const formData = new FormData();
      formData.append("type", type);
      formData.append("file", file);
      const { url } = await apiFetch<{ url: string }>("/api/admin/certificates/templates", {
        method: "POST",
        body: formData,
      });
      setUrls((prev) => ({ ...prev, [type]: url }));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setBusy(null);
      e.target.value = "";
    }
  }

  async function handleRemove(type: CertificateType) {
    setBusy(type);
    setError(null);
    try {
      await apiFetch(`/api/admin/certificates/templates/${type}`, { method: "DELETE" });
      setUrls((prev) => ({ ...prev, [type]: null }));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to remove template.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">
        Upload an A4 portrait image (PNG or JPG, e.g. 2480 × 3508 px) for each certificate type. It becomes the
        page background, so it should already contain your school name, logo and border — the student&apos;s
        details are printed on top of it. With no template uploaded, the built-in design is used.
      </p>

      <div className="grid gap-4 md:grid-cols-3">
        {Object.values(CertificateType).map((type) => {
          const url = urls[type];
          const isBusy = busy === type;
          return (
            <div key={type} className="space-y-3 rounded-lg border border-border p-4">
              <p className="text-sm font-medium text-primary">{CERT_TYPE_LABELS[type]}</p>

              <div className="flex aspect-[210/297] w-full items-center justify-center overflow-hidden rounded-md border border-dashed border-border bg-secondary/30">
                {url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={resolveAssetUrl(url) ?? undefined} alt={`${CERT_TYPE_LABELS[type]} template`} className="h-full w-full object-contain" />
                ) : (
                  <span className="px-3 text-center text-xs text-muted-foreground">Using built-in design</span>
                )}
              </div>

              <div className="flex items-center gap-2">
                <input
                  ref={(el) => {
                    inputRefs.current[type] = el;
                  }}
                  type="file"
                  accept="image/png,image/jpeg"
                  className="hidden"
                  onChange={(e) => handleFile(type, e)}
                />
                <Button size="sm" variant="outline" disabled={isBusy} onClick={() => inputRefs.current[type]?.click()}>
                  {isBusy ? <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" /> : <Upload className="mr-2 h-3.5 w-3.5" />}
                  {url ? "Replace" : "Upload"}
                </Button>
                {url && (
                  <Button size="sm" variant="ghost" disabled={isBusy} onClick={() => handleRemove(type)}>
                    <X className="mr-1 h-3.5 w-3.5" /> Remove
                  </Button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {error && <p className="text-sm text-destructive">{error}</p>}
    </div>
  );
}