"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { apiFetch, cmsImage, cmsJson, cmsText, type CmsEntry } from "@/lib/api";
import { ImageFrame } from "@/components/client/ImageFrame";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Award, Bell, ArrowRight, CalendarDays } from "lucide-react";
import { formatDate } from "@/lib/utils";

interface NoticeItem {
  id: string;
  title: string;
  content: string;
  publishedAt: string | null;
  createdAt: string;
}

export default function LandingPage() {
  const [landingContent, setLandingContent] = useState<CmsEntry[]>([]);
  const [publishedNotices, setPublishedNotices] = useState<NoticeItem[]>([]);

  useEffect(() => {
    Promise.all([
      apiFetch<{ items: CmsEntry[] }>("/api/public/cms?section=landing"),
      apiFetch<{ items: NoticeItem[] }>("/api/public/notices?limit=5"),
    ])
      .then(([cmsRes, noticeRes]) => {
        setLandingContent(cmsRes.items);
        setPublishedNotices(noticeRes.items);
      })
      .catch(() => {});
  }, []);

  const heroTitle = cmsText(landingContent, "landing.hero.title");
  const heroSubtitle = cmsText(landingContent, "landing.hero.subtitle");
  const heroImage = cmsImage(landingContent, "landing.hero.image");
  const welcomeHeading = cmsText(landingContent, "landing.welcome.heading");
  const welcomeBody = cmsText(landingContent, "landing.welcome.body");
  const welcomeImage = cmsImage(landingContent, "landing.welcome.image");
  const achievements = cmsJson<{ title: string; description: string; year?: string }>(
    landingContent,
    "landing.achievements"
  );

  return (
    <div>
      <section className="relative min-h-[380px] sm:min-h-[420px] md:min-h-0">
        <ImageFrame
          src={heroImage}
          alt={heroTitle || "School hero banner"}
          ratio="auto"
          fit="cover"
          priority
          className="absolute inset-0 h-full w-full rounded-none md:relative md:aspect-[21/9]"
        />
        <div className="relative z-10 flex min-h-[380px] items-center bg-gradient-to-r from-primary/85 via-primary/55 to-primary/20 py-12 sm:min-h-[420px] md:absolute md:inset-0 md:min-h-0 md:via-primary/40 md:to-transparent md:py-0">
          <div className="container">
            <div className="max-w-xl text-primary-foreground">
              <h1 className="font-display text-3xl font-bold leading-tight sm:text-4xl md:text-5xl">
                {heroTitle}
              </h1>
              <p className="mt-3 text-base text-primary-foreground/90 sm:mt-4 sm:text-lg">
                {heroSubtitle}
              </p>
              <div className="mt-6 flex flex-wrap gap-3 sm:mt-8 sm:gap-4">
                <Button asChild size="lg" variant="accent">
                  <Link href="/contact">
                    Apply for Admission <ArrowRight className="ml-2 h-4 w-4" />
                  </Link>
                </Button>
                <Button asChild size="lg" variant="outline" className="border-primary-foreground/40 bg-transparent text-primary-foreground hover:bg-primary-foreground/10">
                  <Link href="/about">Learn More</Link>
                </Button>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="container py-12 md:py-20">
        <div className="grid items-center gap-8 md:grid-cols-2 md:gap-12">
          <ImageFrame src={welcomeImage} alt={welcomeHeading || "Welcome"} ratio="square" fit="cover" />
          <div>
            <span className="text-sm font-semibold uppercase tracking-wide text-accent">Welcome</span>
            <h2 className="mt-2 font-display text-2xl font-bold text-primary sm:text-3xl">
              {welcomeHeading}
            </h2>
            <div className="mt-4 whitespace-pre-line leading-relaxed text-muted-foreground">
              {welcomeBody}
            </div>
          </div>
        </div>
      </section>

      <section className="bg-secondary/40 py-12 md:py-20">
        <div className="container">
          <div className="mb-8 text-center md:mb-10">
            <span className="text-sm font-semibold uppercase tracking-wide text-accent">Excellence</span>
            <h2 className="mt-2 font-display text-2xl font-bold text-primary sm:text-3xl">Our Achievements</h2>
          </div>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {achievements.length === 0 ? (
              <p className="col-span-full text-center text-muted-foreground">
                Achievements will appear here once added from the CMS panel.
              </p>
            ) : (
              achievements.map((achievement, idx) => (
                <Card key={idx}>
                  <CardHeader className="flex flex-row items-start gap-3 space-y-0">
                    <Award className="mt-1 h-6 w-6 shrink-0 text-accent" />
                    <div>
                      <CardTitle className="text-base">{achievement.title}</CardTitle>
                      {achievement.year && (
                        <span className="text-xs text-muted-foreground">{achievement.year}</span>
                      )}
                    </div>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground">{achievement.description}</p>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </div>
      </section>

      <section className="container py-12 md:py-20">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4 md:mb-10">
          <div>
            <span className="text-sm font-semibold uppercase tracking-wide text-accent">Stay Informed</span>
            <h2 className="mt-2 font-display text-2xl font-bold text-primary sm:text-3xl">Latest Notices</h2>
          </div>
          <Button asChild variant="outline">
            <Link href="/notices">
              View All <ArrowRight className="ml-2 h-4 w-4" />
            </Link>
          </Button>
        </div>

        <div className="space-y-4">
          {publishedNotices.length === 0 ? (
            <p className="text-muted-foreground">No notices published yet.</p>
          ) : (
            publishedNotices.map((notice) => (
              <Card key={notice.id} className="transition-shadow hover:shadow-md">
                <CardContent className="flex items-start gap-4 p-5">
                  <div className="rounded-md bg-secondary p-2">
                    <Bell className="h-5 w-5 text-primary" />
                  </div>
                  <div className="flex-1">
                    <h3 className="font-medium text-primary">{notice.title}</h3>
                    <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{notice.content}</p>
                    <span className="mt-2 flex items-center gap-1 text-xs text-muted-foreground">
                      <CalendarDays className="h-3 w-3" />
                      {notice.publishedAt ? formatDate(notice.publishedAt) : formatDate(notice.createdAt)}
                    </span>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </div>
      </section>
    </div>
  );
}
