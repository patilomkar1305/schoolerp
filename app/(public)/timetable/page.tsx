"use client";

import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import { PublicTimetableViewer } from "@/components/client/PublicTimetableViewer";

export default function PublicTimetablePage() {
  const [classSections, setClassSections] = useState<{ className: string; section: string }[]>([]);

  useEffect(() => {
    apiFetch<{ items: { className: string; section: string }[] }>("/api/public/classes")
      .then((res) => setClassSections(res.items))
      .catch(() => {});
  }, []);

  return (
    <div className="container py-10 md:py-16">
      <div className="mb-8 text-center md:mb-12">
        <span className="text-sm font-semibold uppercase tracking-wide text-accent">Academics</span>
        <h1 className="mt-2 font-display text-2xl font-bold text-primary sm:text-3xl">Timetable</h1>
        <p className="mt-2 text-muted-foreground">Select a class and division to view its weekly schedule.</p>
      </div>

      <div className="mx-auto max-w-4xl">
        <PublicTimetableViewer classSections={classSections} />
      </div>
    </div>
  );
}
