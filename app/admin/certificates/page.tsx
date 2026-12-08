"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CertificateType } from "@/lib/enums";
import { apiFetch } from "@/lib/api";
import { templateKey } from "@/lib/certificate-template";
import { CertificateGeneratorForm } from "@/components/admin/CertificateGeneratorForm";
import { CertificateTemplateManager } from "@/components/admin/CertificateTemplateManager";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const TABS = [
  { key: "generate", label: "Generate", href: "/admin/certificates" },
  { key: "templates", label: "Templates", href: "/admin/certificates?tab=templates" },
] as const;

function CertificateGeneratorContent() {
  const searchParams = useSearchParams();
  const tab = searchParams.get("tab") === "templates" ? "templates" : "generate";
  const [templateUrls, setTemplateUrls] = useState<Record<CertificateType, string | null>>({
    BONAFIDE: null,
    TRANSFER: null,
    CHARACTER: null,
  });

  useEffect(() => {
    if (tab !== "templates") return;
    apiFetch<{ items: { key: string; imageUrl: string | null }[] }>("/api/admin/certificates/templates")
      .then((res) => {
        const types = Object.values(CertificateType);
        const mapped = Object.fromEntries(
          types.map((t) => [t, res.items.find((e) => e.key === templateKey(t))?.imageUrl ?? null])
        ) as Record<CertificateType, string | null>;
        setTemplateUrls(mapped);
      })
      .catch(() => {});
  }, [tab]);

  return (
    <div>
      <h1 className="font-display text-2xl font-bold text-primary">Certificate Generator</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Select a student and certificate type, preview the PDF, then generate and print.
      </p>

      <div className="mt-6 inline-flex gap-1 rounded-lg bg-secondary p-1">
        {TABS.map((t) => (
          <Link
            key={t.key}
            href={t.href}
            className={`rounded-md px-4 py-1.5 text-sm font-medium transition-colors ${
              tab === t.key ? "bg-background text-primary shadow-sm" : "text-muted-foreground"
            }`}
          >
            {t.label}
          </Link>
        ))}
      </div>

      {tab === "templates" ? (
        <Card className="mt-6">
          <CardHeader>
            <CardTitle>Certificate Templates</CardTitle>
          </CardHeader>
          <CardContent>
            <CertificateTemplateManager initial={templateUrls} />
          </CardContent>
        </Card>
      ) : (
        <div className="mt-6">
          <CertificateGeneratorForm />
        </div>
      )}
    </div>
  );
}

export default function CertificateGeneratorPage() {
  return (
    <Suspense fallback={<div className="text-sm text-muted-foreground">Loading...</div>}>
      <CertificateGeneratorContent />
    </Suspense>
  );
}
