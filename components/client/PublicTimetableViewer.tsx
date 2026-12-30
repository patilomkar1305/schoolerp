"use client";

import { useState } from "react";
import { apiFetch } from "@/lib/api";
import { academicYearOf } from "@/lib/academic-year";
import { formatTime12 } from "@/lib/utils";
import { Loader2 } from "lucide-react";

// Sunday removed — not a school day.
const DAY_COLUMNS = [
  { value: 1, label: "Mon" },
  { value: 2, label: "Tue" },
  { value: 3, label: "Wed" },
  { value: 4, label: "Thu" },
  { value: 5, label: "Fri" },
  { value: 6, label: "Sat" },
];

interface TimetableSlot {
  id: string;
  dayOfWeek: number;
  periodNumber: number;
  subjectName: string;
  startTime: string;
  endTime: string;
}

export function PublicTimetableViewer({ classSections }: { classSections: { className: string; section: string }[] }) {
  const classes = Array.from(new Set(classSections.map((cs) => cs.className)));
  const [className, setClassName] = useState(classes[0] ?? "");
  const sections = classSections.filter((cs) => cs.className === className).map((cs) => cs.section);
  const [section, setSection] = useState(sections[0] ?? "");
  const [slots, setSlots] = useState<TimetableSlot[] | null>(null);
  const [loading, setLoading] = useState(false);

  function handleClassChange(value: string) {
    setClassName(value);
    setSection(classSections.find((cs) => cs.className === value)?.section ?? "");
    setSlots(null);
  }

  async function handleLoad() {
    setLoading(true);
    try {
      const year = academicYearOf();
      const res = await apiFetch<{ items: TimetableSlot[] }>(
        `/api/public/timetable?year=${encodeURIComponent(year)}&className=${encodeURIComponent(className)}&section=${encodeURIComponent(section)}`
      );
      setSlots(res.items);
    } finally {
      setLoading(false);
    }
  }

  if (classSections.length === 0) {
    return <p className="text-sm text-muted-foreground">No timetable has been published yet.</p>;
  }

  const periodRows = Array.from(
    { length: Math.max(1, ...(slots ?? []).map((s) => s.periodNumber)) },
    (_, i) => i + 1
  );

  return (
    <div>
      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
        <div className="w-full sm:w-auto">
          <label className="mb-1 block text-sm font-medium text-primary">Class</label>
          <select
            value={className}
            onChange={(e) => handleClassChange(e.target.value)}
            className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm sm:w-40"
          >
            {classes.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
        <div className="w-full sm:w-auto">
          <label className="mb-1 block text-sm font-medium text-primary">Division</label>
          <select
            value={section}
            onChange={(e) => {
              setSection(e.target.value);
              setSlots(null);
            }}
            className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm sm:w-40"
          >
            {sections.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
        <button
          onClick={handleLoad}
          disabled={loading || !className || !section}
          className="flex h-10 w-full items-center justify-center gap-2 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground disabled:opacity-60 sm:w-auto"
        >
          {loading && <Loader2 className="h-4 w-4 animate-spin" />}
          Load Timetable
        </button>
      </div>

      {slots && (
        <div className="mt-6 overflow-x-auto rounded-lg border border-border">
          <table className="w-full min-w-[600px] border-collapse text-sm">
            <thead>
              <tr className="border-b border-border bg-secondary/50 text-xs uppercase text-muted-foreground">
                <th className="w-16 border-r border-border px-3 py-3 text-left">Period</th>
                {DAY_COLUMNS.map((d) => (
                  <th key={d.value} className="border-r border-border px-3 py-3 text-left last:border-r-0">
                    {d.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {slots.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-3 py-6 text-center text-muted-foreground">
                    No timetable published for this class and division yet.
                  </td>
                </tr>
              ) : (
                periodRows.map((period) => (
                  <tr key={period} className="border-b border-border last:border-0">
                    <td className="border-r border-border px-3 py-3 font-medium text-muted-foreground">{period}</td>
                    {DAY_COLUMNS.map((d) => {
                      const slot = slots.find((s) => s.dayOfWeek === d.value && s.periodNumber === period);
                      return (
                        <td key={d.value} className="border-r border-border px-3 py-3 last:border-r-0">
                          {slot ? (
                            <div>
                              <p className="font-medium text-primary">{slot.subjectName}</p>
                              <p className="text-xs text-muted-foreground">
                                {formatTime12(slot.startTime)}–{formatTime12(slot.endTime)}
                              </p>
                            </div>
                          ) : (
                            <span className="text-muted-foreground">—</span>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}