"use client";

import { useEffect, useState } from "react";
import { apiFetch, cmsJson, cmsText, type CmsEntry } from "@/lib/api";
import { academicYearOf } from "@/lib/academic-year";
import { formatDate } from "@/lib/utils";
import { CalendarDays } from "lucide-react";

interface CalendarEvent {
  id: string;
  title: string;
  startDate: string;
  endDate: string;
  isHoliday: boolean;
}

interface ExamScheduleRow {
  className: string;
  subjectName: string;
  examDate: string | null;
  maxMarks: number;
  examinationName: string;
}

export default function AcademicsPage() {
  const [content, setContent] = useState<CmsEntry[]>([]);
  const [calendarEvents, setCalendarEvents] = useState<CalendarEvent[]>([]);
  const [examSchedule, setExamSchedule] = useState<ExamScheduleRow[]>([]);

  useEffect(() => {
    const year = encodeURIComponent(academicYearOf());
    Promise.all([
      apiFetch<{ items: CmsEntry[] }>("/api/public/cms?section=academics"),
      apiFetch<{ items: CalendarEvent[] }>(`/api/public/calendar?year=${year}`),
      apiFetch<{ items: ExamScheduleRow[] }>(`/api/public/exam-schedule?year=${year}`),
    ])
      .then(([cmsRes, calRes, examRes]) => {
        setContent(cmsRes.items);
        setCalendarEvents(calRes.items);
        setExamSchedule(examRes.items);
      })
      .catch(() => {});
  }, []);

  const overview = cmsText(content, "academics.overview");
  const rawCurriculum = cmsJson<{ grade: string; subjects: string; description?: string }>(
    content,
    "academics.curriculum"
  );
  const curriculum = rawCurriculum.map((row) => ({
    ...row,
    subjectList: row.subjects ? row.subjects.split(",").map((s) => s.trim()).filter(Boolean) : [],
  }));

  const scheduleByClass = new Map<string, Map<string, ExamScheduleRow[]>>();
  for (const row of examSchedule) {
    if (!scheduleByClass.has(row.className)) scheduleByClass.set(row.className, new Map());
    const byExam = scheduleByClass.get(row.className)!;
    if (!byExam.has(row.examinationName)) byExam.set(row.examinationName, []);
    byExam.get(row.examinationName)!.push(row);
  }

  return (
    <div className="container py-10 md:py-16">
      <div className="mb-8 text-center md:mb-12">
        <span className="text-sm font-semibold uppercase tracking-wide text-accent">Curriculum</span>
        <h1 className="mt-2 font-display text-2xl font-bold text-primary sm:text-3xl">Academics</h1>
      </div>

      <div className="mx-auto mb-12 max-w-3xl whitespace-pre-line text-center leading-relaxed text-muted-foreground md:mb-16">
        {overview}
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {curriculum.length === 0 ? (
          <p className="col-span-full text-center text-muted-foreground">
            Curriculum details will appear here once configured in the CMS panel.
          </p>
        ) : (
          curriculum.map((grade, idx) => (
            <div key={idx} className="rounded-lg border border-border p-5">
              <h3 className="font-semibold text-primary">{grade.grade}</h3>
              {grade.description && <p className="mt-1 text-sm text-muted-foreground">{grade.description}</p>}
              <ul className="mt-3 flex flex-wrap gap-2">
                {grade.subjectList.map((subject) => (
                  <li key={subject} className="rounded-full bg-secondary px-3 py-1 text-xs text-secondary-foreground">
                    {subject}
                  </li>
                ))}
              </ul>
            </div>
          ))
        )}
      </div>

      {scheduleByClass.size > 0 && (
        <div className="mt-16">
          <h2 className="mb-6 text-center text-xl font-semibold text-primary">Exam Schedule</h2>
          <div className="space-y-10">
            {[...scheduleByClass.entries()].map(([className, byExam]) => (
              <div key={className}>
                <h3 className="text-lg font-semibold text-primary">Class {className}</h3>
                <div className="mt-3 grid gap-6 sm:grid-cols-2">
                  {[...byExam.entries()].map(([examName, rows]) => (
                    <div key={examName} className="min-w-0 overflow-hidden rounded-lg border border-border">
                      <div className="border-b border-border bg-secondary/50 px-4 py-2 text-sm font-medium text-primary">
                        {examName}
                      </div>
                      <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                          <thead className="text-left text-xs uppercase text-muted-foreground">
                            <tr>
                              <th className="px-4 py-2">Subject</th>
                              <th className="px-4 py-2">Date</th>
                              <th className="px-4 py-2">Max Marks</th>
                            </tr>
                          </thead>
                          <tbody>
                            {rows.map((r, i) => (
                              <tr key={i} className="border-t border-border">
                                <td className="px-4 py-2">{r.subjectName}</td>
                                <td className="whitespace-nowrap px-4 py-2">
                                  {r.examDate ? new Date(r.examDate).toLocaleDateString() : "TBD"}
                                </td>
                                <td className="px-4 py-2">{r.maxMarks}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {calendarEvents.length > 0 && (
        <div className="mt-16">
          <h2 className="mb-6 text-center text-xl font-semibold text-primary">Academic Calendar</h2>
          <div className="mx-auto max-w-2xl space-y-3">
            {calendarEvents.map((event) => (
              <div key={event.id} className="flex items-center gap-3 rounded-md border border-border p-3">
                <CalendarDays className="h-4 w-4 shrink-0 text-accent" />
                <div className="flex-1">
                  <p className="text-sm font-medium text-primary">{event.title}</p>
                  <p className="text-xs text-muted-foreground">
                    {formatDate(event.startDate)} – {formatDate(event.endDate)}
                    {event.isHoliday ? " · Holiday" : ""}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
