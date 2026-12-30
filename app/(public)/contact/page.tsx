"use client";

import { useEffect, useState } from "react";
import { apiFetch, cmsText, type CmsEntry } from "@/lib/api";
import { AdmissionEnquiryForm } from "@/components/client/AdmissionEnquiryForm";
import { Card, CardContent } from "@/components/ui/card";
import { MapPin, Phone, Mail, ExternalLink } from "lucide-react";

function parseGoogleMapsInput(rawValue?: string | null): {
  embedUrl: string | null;
  externalUrl: string | null;
} {
  const trimmed = rawValue?.trim();
  if (!trimmed) return { embedUrl: null, externalUrl: null };

  const iframeSrcMatch = trimmed.match(/<iframe[^>]+src=["']([^"']+)["']/i);
  const candidate = iframeSrcMatch ? iframeSrcMatch[1].trim() : trimmed;

  let parsed: URL;
  try {
    parsed = new URL(candidate);
  } catch {
    return { embedUrl: null, externalUrl: null };
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    return { embedUrl: null, externalUrl: null };
  }

  const hostname = parsed.hostname.toLowerCase();
  const isGoogleMapsHost =
    hostname === "maps.google.com" ||
    hostname.endsWith(".google.com") ||
    hostname === "maps.app.goo.gl" ||
    hostname === "goo.gl";

  if (!isGoogleMapsHost) return { embedUrl: null, externalUrl: candidate };
  if (parsed.pathname.startsWith("/maps/embed") || parsed.searchParams.get("output") === "embed") {
    return { embedUrl: candidate, externalUrl: candidate };
  }
  if (hostname === "maps.app.goo.gl" || hostname === "goo.gl") {
    return { embedUrl: null, externalUrl: candidate };
  }

  const queryParam = parsed.searchParams.get("q");
  if (queryParam) {
    return {
      embedUrl: `https://maps.google.com/maps?q=${encodeURIComponent(queryParam)}&output=embed`,
      externalUrl: candidate,
    };
  }

  const placeMatch = parsed.pathname.match(/\/maps\/place\/([^/]+)/);
  if (placeMatch?.[1]) {
    const placeQuery = decodeURIComponent(placeMatch[1].replace(/\+/g, " "));
    return {
      embedUrl: `https://maps.google.com/maps?q=${encodeURIComponent(placeQuery)}&output=embed`,
      externalUrl: candidate,
    };
  }

  const coordMatch = parsed.pathname.match(/@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/);
  if (coordMatch) {
    return {
      embedUrl: `https://maps.google.com/maps?q=${coordMatch[1]},${coordMatch[2]}&output=embed`,
      externalUrl: candidate,
    };
  }

  return { embedUrl: null, externalUrl: candidate };
}

export default function ContactPage() {
  const [cms, setCms] = useState<CmsEntry[]>([]);

  useEffect(() => {
    apiFetch<{ items: CmsEntry[] }>("/api/public/cms?sections=org,admissions")
      .then((res) => setCms(res.items))
      .catch(() => {});
  }, []);

  const address = cmsText(cms, "org.address");
  const phone = cmsText(cms, "org.phone");
  const email = cmsText(cms, "org.email");
  const mapEmbedRaw = cmsText(cms, "org.mapEmbedUrl");
  const { embedUrl: mapEmbedUrl, externalUrl: mapExternalUrl } = parseGoogleMapsInput(mapEmbedRaw);
  const criteria = cmsText(cms, "admissions.criteria");
  const feeDetails = cmsText(cms, "admissions.feeDetails");

  return (
    <div className="container py-10 md:py-16">
      <div className="mb-8 text-center md:mb-12">
        <span className="text-sm font-semibold uppercase tracking-wide text-accent">Get In Touch</span>
        <h1 className="mt-2 font-display text-2xl font-bold text-primary sm:text-3xl">Contact Us</h1>
        <p className="mt-2 text-muted-foreground">
          Reach us directly, or send an admission enquiry and we'll get back to you.
        </p>
      </div>

      <div className="mx-auto grid max-w-5xl gap-8 lg:grid-cols-2 lg:gap-10">
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-3">
            <Card>
              <CardContent className="flex flex-col items-center gap-2 p-5 text-center">
                <MapPin className="h-5 w-5 text-accent" />
                <p className="font-medium text-primary">Address</p>
                <p className="w-full break-words text-sm text-muted-foreground">{address}</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="flex flex-col items-center gap-2 p-5 text-center">
                <Phone className="h-5 w-5 text-accent" />
                <p className="font-medium text-primary">Phone</p>
                <p className="w-full break-words text-sm text-muted-foreground">{phone}</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="flex flex-col items-center gap-2 p-5 text-center">
                <Mail className="h-5 w-5 text-accent" />
                <p className="font-medium text-primary">Email</p>
                <p className="w-full break-words text-sm text-muted-foreground">{email}</p>
              </CardContent>
            </Card>
          </div>

          <div className="img-frame aspect-video rounded-lg">
            {mapEmbedUrl ? (
              <iframe
                src={mapEmbedUrl}
                className="h-full w-full border-0"
                loading="lazy"
                allowFullScreen
                referrerPolicy="no-referrer-when-downgrade"
                title="School location map"
              />
            ) : mapExternalUrl ? (
              <div className="flex h-full w-full flex-col items-center justify-center gap-3 p-6 text-center text-sm text-muted-foreground">
                <MapPin className="h-6 w-6 text-accent" />
                <p>
                  This Google Maps short link cannot be embedded directly. Open it below or paste the{" "}
                  <span className="font-medium text-foreground">Share → Embed a map</span> URL in the CMS panel.
                </p>
                <a
                  href={mapExternalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-md bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground hover:bg-primary/90"
                >
                  Open in Google Maps
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            ) : (
              <div className="flex h-full w-full items-center justify-center p-4 text-center text-sm text-muted-foreground">
                Map will appear here once configured in the CMS panel.
              </div>
            )}
          </div>
        </div>

        <AdmissionEnquiryForm />
      </div>

      <div className="mx-auto mt-16 max-w-5xl space-y-8 border-t border-border pt-12">
        <div>
          <h2 className="mb-3 text-xl font-semibold text-primary">Admissions — Eligibility Criteria</h2>
          <div className="whitespace-pre-line leading-relaxed text-muted-foreground">{criteria}</div>
        </div>
        <div>
          <h2 className="mb-3 text-xl font-semibold text-primary">Fee Structure</h2>
          <div className="whitespace-pre-line leading-relaxed text-muted-foreground">{feeDetails}</div>
        </div>
      </div>
    </div>
  );
}
