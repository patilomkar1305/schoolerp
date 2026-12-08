"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { apiFetch, getStoredAcademicYear } from "@/lib/api";
import { academicYearOf } from "@/lib/academic-year";
import { TimetableManager } from "@/components/admin/TimetableManager";

interface TimetableSlot {
  id: string;
  className: string;
  section: string;
  dayOfWeek: number;
  periodNumber: number;
  subjectName: string;
  startTime: string;
  endTime: string;
}

function TimetableContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [divisions, setDivisions] = useState<{ className: string; section: string }[]>([]);
  const [allSlots, setAllSlots] = useState<TimetableSlot[]>([]);

  useEffect(() => {
    const year = getStoredAcademicYear(academicYearOf());
    apiFetch<{ divisions: { className: string; section: string }[]; slots: TimetableSlot[] }>(
      `/api/admin/timetable?year=${encodeURIComponent(year)}`
    )
      .then((res) => {
        setDivisions(res.divisions);
        setAllSlots(res.slots);
      })
      .catch(() => {});
  }, []);

  const className = searchParams.get("className") || divisions[0]?.className || "";
  const section = searchParams.get("section") || divisions[0]?.section || "";
  const slots = allSlots.filter((s) => s.className === className && s.section === section);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-primary">Timetable</h1>
          <p className="mt-1 text-sm text-muted-foreground">Manage weekly class schedules.</p>
        </div>

        {divisions.length > 0 && (
          <div className="flex gap-2">
            {divisions.map((d) => {
              const active = d.className === className && d.section === section;
              return (
                <button
                  key={`${d.className}-${d.section}`}
                  onClick={() =>
                    router.push(
                      `/admin/timetable?className=${encodeURIComponent(d.className)}&section=${encodeURIComponent(d.section)}`
                    )
                  }
                  className={`rounded-md border px-3 py-1.5 text-sm ${
                    active ? "border-primary bg-primary text-primary-foreground" : "border-border bg-background"
                  }`}
                >
                  Class {d.className} - {d.section}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {className && section ? (
        <TimetableManager key={`${className}-${section}`} className={className} section={section} initialSlots={slots} />
      ) : (
        <p className="text-sm text-muted-foreground">Create a class division under Classes first.</p>
      )}
    </div>
  );
}

export default function TimetablePage() {
  return (
    <Suspense fallback={<div className="text-sm text-muted-foreground">Loading...</div>}>
      <TimetableContent />
    </Suspense>
  );
}
