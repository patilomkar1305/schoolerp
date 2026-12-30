"use client";

import { useEffect, useState } from "react";
import { apiFetch, cmsJson, cmsText, type CmsEntry } from "@/lib/api";
import { ImageFrame } from "@/components/client/ImageFrame";

export default function AboutPage() {
  const [content, setContent] = useState<CmsEntry[]>([]);

  useEffect(() => {
    apiFetch<{ items: CmsEntry[] }>("/api/public/cms?section=about")
      .then((res) => setContent(res.items))
      .catch(() => {});
  }, []);

  const vision = cmsText(content, "about.vision");
  const mission = cmsText(content, "about.mission");
  const leadershipMessages = cmsJson<{ name: string; designation: string; message: string; photoUrl?: string }>(
    content,
    "about.leadershipMessages"
  );

  return (
    <div className="container py-10 md:py-16">
      <div className="mb-8 text-center md:mb-12">
        <span className="text-sm font-semibold uppercase tracking-wide text-accent">Who We Are</span>
        <h1 className="mt-2 font-display text-2xl font-bold text-primary sm:text-3xl">About Us</h1>
      </div>

      <div className="mb-12 grid gap-8 md:mb-16 md:grid-cols-2 md:gap-10">
        <div>
          <h2 className="mb-3 text-xl font-semibold text-primary">Our Vision</h2>
          <div className="whitespace-pre-line leading-relaxed text-muted-foreground">{vision}</div>
        </div>
        <div>
          <h2 className="mb-3 text-xl font-semibold text-primary">Our Mission</h2>
          <div className="whitespace-pre-line leading-relaxed text-muted-foreground">{mission}</div>
        </div>
      </div>

      <div>
        <h2 className="mb-6 text-center text-xl font-semibold text-primary">Leadership Messages</h2>
        <div className="grid gap-6 md:grid-cols-2 md:gap-8">
          {leadershipMessages.length === 0 ? (
            <p className="col-span-full text-center text-muted-foreground">
              Leadership messages will appear here once added from the CMS panel.
            </p>
          ) : (
            leadershipMessages.map((leader, idx) => (
              <div key={idx} className="flex flex-col items-center gap-4 rounded-lg border border-border p-5 text-center sm:flex-row sm:items-start sm:text-left">
                <ImageFrame
                  src={leader.photoUrl}
                  alt={leader.name}
                  ratio="square"
                  fit="cover"
                  className="h-24 w-24 shrink-0 rounded-full"
                />
                <div className="min-w-0">
                  <p className="font-semibold text-primary">{leader.name}</p>
                  <p className="text-xs uppercase tracking-wide text-muted-foreground">{leader.designation}</p>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{leader.message}</p>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
