"use client";

import { useEffect, useState } from "react";
import { apiFetch, getStoredAcademicYear } from "@/lib/api";
import { academicYearOf } from "@/lib/academic-year";
import { ExaminationsManager } from "@/components/admin/ExaminationsManager";

interface ExamSubjectRow {
  id: string;
  subjectName: string;
  className: string;
  maxMarks: number;
  passMarks: number;
  examDate: string | null;
  customFields: Record<string, string> | null;
}

interface ExaminationRow {
  id: string;
  name: string;
  subjects: ExamSubjectRow[];
}

export default function ExaminationsPage() {
  const [examinations, setExaminations] = useState<ExaminationRow[]>([]);

  useEffect(() => {
    const year = getStoredAcademicYear(academicYearOf());
    apiFetch<{ items: ExaminationRow[] }>(`/api/admin/examinations?year=${encodeURIComponent(year)}`)
      .then((res) => setExaminations(res.items))
      .catch(() => {});
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-primary">Examinations</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Create examinations and configure subjects, max marks, and dates per class.
        </p>
      </div>

      <ExaminationsManager initialExaminations={examinations} />
    </div>
  );
}
