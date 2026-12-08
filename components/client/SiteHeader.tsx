"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { apiFetch, cmsImage, cmsText, type CmsEntry } from "@/lib/api";
import { ImageFrame } from "@/components/client/ImageFrame";
import { GraduationCap } from "lucide-react";

const NAV_LINKS = [
  { href: "/about", label: "About" },
  { href: "/academics", label: "Academics" },
  { href: "/gallery", label: "Gallery" },
  { href: "/blogs", label: "Blog" },
  { href: "/notices", label: "Notices" },
  { href: "/timetable", label: "Timetable" },
  { href: "/contact", label: "Contact Us" },
];

export function SiteHeader() {
  const [orgContent, setOrgContent] = useState<CmsEntry[]>([]);

  useEffect(() => {
    apiFetch<{ items: CmsEntry[] }>("/api/public/cms?section=org")
      .then((res) => setOrgContent(res.items))
      .catch(() => {});
  }, []);

  const schoolName = cmsText(orgContent, "org.schoolName");
  const logoUrl = cmsImage(orgContent, "org.logo");

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/95 backdrop-blur">
      <div className="container flex h-16 items-center justify-between">
        <Link href="/" className="flex items-center gap-3">
          {logoUrl ? (
            <ImageFrame src={logoUrl} alt={schoolName || "School logo"} ratio="square" fit="contain" className="h-10 w-10 rounded-md" />
          ) : (
            <GraduationCap className="h-8 w-8 text-primary" strokeWidth={1.5} />
          )}
          <span className="font-display text-lg font-semibold text-primary">
            {schoolName}
          </span>
        </Link>

        <nav className="hidden items-center gap-6 md:flex">
          {NAV_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="text-sm font-medium text-muted-foreground transition-colors hover:text-primary"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <Link
          href="/login"
          className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
        >
          Staff Login
        </Link>
      </div>
    </header>
  );
}
