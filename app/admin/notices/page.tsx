"use client";

import { useEffect, useState } from "react";
import { apiFetch, getStoredAcademicYear } from "@/lib/api";
import { academicYearOf } from "@/lib/academic-year";
import { NoticeAudience } from "@/lib/enums";
import { NoticeManager } from "@/components/admin/NoticeManager";

interface NoticeRow {
  id: string;
  title: string;
  content: string;
  audience: NoticeAudience;
  isPublished: boolean;
  createdAt: string;
}

export default function NoticesAdminPage() {
  const [notices, setNotices] = useState<NoticeRow[]>([]);

  useEffect(() => {
    const year = getStoredAcademicYear(academicYearOf());
    apiFetch<{ items: NoticeRow[] }>(`/api/admin/notices?year=${encodeURIComponent(year)}`)
      .then((res) => setNotices(res.items))
      .catch(() => {});
  }, []);

  return (
    <div>
      <h1 className="font-display text-2xl font-bold text-primary">Notice Engine</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Create notices and toggle Publish to Website to push them live to the public site.
      </p>

      <div className="mt-6">
        <NoticeManager key={notices.length} initialNotices={notices} />
      </div>
    </div>
  );
}
