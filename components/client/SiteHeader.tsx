"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { apiFetch, cmsImage, cmsText, type CmsEntry } from "@/lib/api";
import { ImageFrame } from "@/components/client/ImageFrame";
import { GraduationCap, Menu, X } from "lucide-react";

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
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    apiFetch<{ items: CmsEntry[] }>("/api/public/cms?section=org")
      .then((res) => setOrgContent(res.items))
      .catch(() => {});
  }, []);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  const schoolName = cmsText(orgContent, "org.schoolName");
  const logoUrl = cmsImage(orgContent, "org.logo");

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/95 backdrop-blur">
      <div className="container flex h-16 items-center justify-between gap-3">
        <Link href="/" className="flex min-w-0 items-center gap-2.5 sm:gap-3">
          {logoUrl ? (
            <ImageFrame src={logoUrl} alt={schoolName || "School logo"} ratio="square" fit="contain" className="h-9 w-9 shrink-0 rounded-md sm:h-10 sm:w-10" />
          ) : (
            <GraduationCap className="h-7 w-7 shrink-0 text-primary sm:h-8 sm:w-8" strokeWidth={1.5} />
          )}
          <span className="truncate font-display text-base font-semibold text-primary sm:text-lg">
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

        <div className="flex shrink-0 items-center gap-2">
          <Link
            href="/login"
            className="hidden rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 sm:inline-block"
          >
            Staff Login
          </Link>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={mobileMenuOpen}
            className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-border text-primary transition-colors hover:bg-secondary md:hidden"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <div className="border-t border-border bg-background md:hidden">
          <nav className="container flex flex-col gap-1 py-4">
            {NAV_LINKS.map((link) => {
              const isActive = pathname === link.href;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`rounded-md px-3 py-2.5 text-sm font-medium transition-colors ${
                    isActive
                      ? "bg-secondary text-primary"
                      : "text-muted-foreground hover:bg-secondary/60 hover:text-primary"
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
            <Link
              href="/login"
              onClick={() => setMobileMenuOpen(false)}
              className="mt-2 rounded-md bg-primary px-4 py-2.5 text-center text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 sm:hidden"
            >
              Staff Login
            </Link>
          </nav>
        </div>
      )}
    </header>
  );
}
