"use client";

import { useEffect, useState } from "react";
import { apiFetch, resolveAssetUrl } from "@/lib/api";
import { Card, CardContent } from "@/components/ui/card";
import { Bell, CalendarDays } from "lucide-react";
import { formatDate } from "@/lib/utils";

interface NoticeItem {
  id: string;
  title: string;
  content: string;
  attachmentUrl: string | null;
  publishedAt: string | null;
  createdAt: string;
}

export default function NoticesPage() {
  const [notices, setNotices] = useState<NoticeItem[]>([]);

  useEffect(() => {
    apiFetch<{ items: NoticeItem[] }>("/api/public/notices")
      .then((res) => setNotices(res.items))
      .catch(() => {});
  }, []);

  return (
    <div className="container py-10 md:py-16">
      <div className="mb-8 text-center md:mb-10">
        <span className="text-sm font-semibold uppercase tracking-wide text-accent">Announcements</span>
        <h1 className="mt-2 font-display text-2xl font-bold text-primary sm:text-3xl">Notices</h1>
      </div>

      <div className="mx-auto max-w-3xl space-y-4">
        {notices.length === 0 ? (
          <p className="text-center text-muted-foreground">No notices published at this time.</p>
        ) : (
          notices.map((notice) => {
            const attachment = resolveAssetUrl(notice.attachmentUrl);
            return (
              <Card key={notice.id}>
                <CardContent className="flex items-start gap-3 p-4 sm:gap-4 sm:p-5">
                  <div className="shrink-0 rounded-md bg-secondary p-2">
                    <Bell className="h-5 w-5 text-primary" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="font-medium text-primary">{notice.title}</h3>
                    <p className="mt-1 whitespace-pre-line text-sm text-muted-foreground">{notice.content}</p>
                    <span className="mt-2 flex items-center gap-1 text-xs text-muted-foreground">
                      <CalendarDays className="h-3 w-3" />
                      {notice.publishedAt ? formatDate(notice.publishedAt) : formatDate(notice.createdAt)}
                    </span>
                    {attachment && (
                      <a
                        href={attachment}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-2 inline-block text-sm text-accent underline underline-offset-2"
                      >
                        View attachment
                      </a>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })
        )}
      </div>
    </div>
  );
}
