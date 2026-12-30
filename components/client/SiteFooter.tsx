"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { apiFetch, cmsJson, cmsText, type CmsEntry } from "@/lib/api";
import { Facebook, Instagram, Youtube, Twitter, Mail, Phone, MapPin } from "lucide-react";

const SOCIAL_ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  facebook: Facebook,
  instagram: Instagram,
  youtube: Youtube,
  twitter: Twitter,
};

export function SiteFooter() {
  const [items, setItems] = useState<CmsEntry[]>([]);

  useEffect(() => {
    apiFetch<{ items: CmsEntry[] }>("/api/public/cms?sections=footer,org")
      .then((res) => setItems(res.items))
      .catch(() => {});
  }, []);

  const schoolName = cmsText(items, "org.schoolName");
  const address = cmsText(items, "org.address");
  const phone = cmsText(items, "org.phone");
  const email = cmsText(items, "org.email");
  const copyrightText = cmsText(items, "footer.copyright");
  const socialLinks = cmsJson<{ platform: string; url: string }>(items, "footer.socialLinks");
  const quickLinks = cmsJson<{ label: string; href: string }>(items, "footer.quickLinks");

  return (
    <footer className="mt-14 border-t border-border bg-primary text-primary-foreground md:mt-24">
      <div className="container grid gap-8 py-10 sm:grid-cols-2 md:grid-cols-4 md:gap-10 md:py-14">
        <div>
          <h3 className="font-display text-lg font-semibold">{schoolName}</h3>
          <div className="mt-4 space-y-2 text-sm text-primary-foreground/80">
            {address && (
              <p className="flex items-start gap-2">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0" /> {address}
              </p>
            )}
            {phone && (
              <p className="flex items-center gap-2">
                <Phone className="h-4 w-4 shrink-0" /> {phone}
              </p>
            )}
            {email && (
              <p className="flex items-center gap-2">
                <Mail className="h-4 w-4 shrink-0" /> {email}
              </p>
            )}
          </div>
        </div>

        <div>
          <h4 className="mb-4 text-sm font-semibold uppercase tracking-wide text-accent">Quick Links</h4>
          <ul className="space-y-2 text-sm text-primary-foreground/80">
            {quickLinks.length === 0 && (
              <li className="text-primary-foreground/50">No quick links configured yet</li>
            )}
            {quickLinks.map((link) => (
              <li key={link.href}>
                <Link href={link.href} className="hover:text-accent">
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h4 className="mb-4 text-sm font-semibold uppercase tracking-wide text-accent">Admissions</h4>
          <ul className="space-y-2 text-sm text-primary-foreground/80">
            <li><Link href="/contact" className="hover:text-accent">Apply for Admission</Link></li>
            <li><Link href="/academics" className="hover:text-accent">Academic Calendar</Link></li>
            <li><Link href="/timetable" className="hover:text-accent">Class Timetables</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="mb-4 text-sm font-semibold uppercase tracking-wide text-accent">Connect</h4>
          <div className="flex gap-3">
            {socialLinks.map((s) => {
              const Icon = SOCIAL_ICON_MAP[s.platform.toLowerCase()];
              if (!Icon) return null;
              return (
                <a
                  key={s.platform}
                  href={s.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={s.platform}
                  className="rounded-full border border-primary-foreground/20 p-2 text-primary-foreground/80 transition-colors hover:border-accent hover:text-accent"
                >
                  <Icon className="h-4 w-4" />
                </a>
              );
            })}
          </div>
        </div>
      </div>

      <div className="border-t border-primary-foreground/10 py-5 text-center text-xs text-primary-foreground/60">
        {copyrightText}
      </div>
    </footer>
  );
}
