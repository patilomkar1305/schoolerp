"use client";

import Link from "next/link";
import { Suspense, useEffect, useState } from "react";
import { Home } from "lucide-react";
import { apiFetch, cmsImage, cmsText, type CmsEntry } from "@/lib/api";
import { ImageFrame } from "@/components/client/ImageFrame";
import { LoginForm } from "@/components/client/LoginForm";

export default function LoginPage() {
  const [authContent, setAuthContent] = useState<CmsEntry[]>([]);

  useEffect(() => {
    apiFetch<{ items: CmsEntry[] }>("/api/public/cms?section=auth")
      .then((res) => setAuthContent(res.items))
      .catch(() => {});
  }, []);

  const bannerUrl = cmsImage(authContent, "auth.loginBanner.image");
  const bannerCaption = cmsText(authContent, "auth.loginBanner.caption");

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center bg-secondary/40 px-4 py-8 sm:py-10">
      <Link
        href="/"
        aria-label="Back to homepage"
        className="mb-6 flex items-center gap-2 self-start rounded-full bg-background px-4 py-2 text-sm font-medium text-muted-foreground shadow-sm transition-colors hover:text-primary sm:absolute sm:left-6 sm:top-6 sm:mb-0"
      >
        <Home className="h-4 w-4" />
        Back to Website
      </Link>

      <div className="w-full max-w-sm space-y-6">
        {bannerUrl && (
          <>
            <ImageFrame src={bannerUrl} alt={bannerCaption || "School banner"} ratio="wide" fit="cover" />
            {bannerCaption && <p className="text-center text-sm text-muted-foreground">{bannerCaption}</p>}
          </>
        )}

        <Suspense fallback={null}>
          <LoginForm />
        </Suspense>
      </div>
    </div>
  );
}
