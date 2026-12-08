"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { apiFetch, getStoredAcademicYear } from "@/lib/api";
import { academicYearOf } from "@/lib/academic-year";
import { MarksEntryFilterForm, type MarksFilterOption } from "@/components/admin/MarksEntryFilterForm";
import { MarksEntryGrid } from "@/components/admin/MarksEntryGrid";

interface MarkPayload {
  options: MarksFilterOption[];
  selectedSubject: { id: string; subjectName: string; maxMarks: number } | null;
  students: {
    id: string;
    firstName: string;
    lastName: string;
    rollNo: string | null;
    marks: { marksObtained: number; grade: string | null }[];
  }[];
}

function MarksEntryContent() {
  const searchParams = useSearchParams();
  const examinationId = searchParams.get("examinationId") ?? "";
  const className = searchParams.get("className") ?? "";
  const section = searchParams.get("section") ?? "";
  const examSubjectId = searchParams.get("examSubjectId") ?? "";

  const [examinations, setExaminations] = useState<{ id: string; name: string }[]>([]);
  const [marksData, setMarksData] = useState<MarkPayload>({
    options: [],
    selectedSubject: null,
    students: [],
  });

  useEffect(() => {
    const year = getStoredAcademicYear(academicYearOf());
    apiFetch<{ items: { id: string; name: string }[] }>(`/api/admin/examinations?year=${encodeURIComponent(year)}`)
      .then((res) => setExaminations(res.items))
      .catch(() => {});
  }, []);

  const loadMarks = useCallback(() => {
    if (!examinationId) {
      setMarksData({ options: [], selectedSubject: null, students: [] });
      return;
    }
    const qs = new URLSearchParams({ examinationId });
    if (className) qs.set("className", className);
    if (section) qs.set("section", section);
    if (examSubjectId) qs.set("examSubjectId", examSubjectId);
    apiFetch<MarkPayload>(`/api/admin/marks?${qs.toString()}`)
      .then(setMarksData)
      .catch(() => {});
  }, [examinationId, className, section, examSubjectId]);

  useEffect(() => {
    loadMarks();
  }, [loadMarks]);

  return (
    <div>
      <h1 className="font-display text-2xl font-bold text-primary">Marks Entry</h1>
      <p className="mt-1 text-sm text-muted-foreground">Enter subject marks for a class.</p>

      <MarksEntryFilterForm
        key={`${examinationId}:${marksData.options.reduce((n, o) => n + o.subjects.length, 0)}`}
        examinations={examinations.map((e) => ({ id: e.id, name: e.name }))}
        initialOptions={marksData.options}
        examinationId={examinationId}
        className={className}
        section={section}
        examSubjectId={examSubjectId}
      />

      {marksData.selectedSubject && (
        <div className="mt-6">
          <MarksEntryGrid
            canEdit={true}
            examinationSubjectId={marksData.selectedSubject.id}
            maxMarks={marksData.selectedSubject.maxMarks}
            students={marksData.students.map((s) => ({
              id: s.id,
              name: `${s.firstName} ${s.lastName}`,
              rollNo: s.rollNo,
              existingMark: s.marks[0]
                ? { marksObtained: Number(s.marks[0].marksObtained), grade: s.marks[0].grade }
                : null,
            }))}
            onSaved={loadMarks}
          />
        </div>
      )}
    </div>
  );
}

export default function MarksEntryPage() {
  return (
    <Suspense fallback={<div className="text-sm text-muted-foreground">Loading...</div>}>
      <MarksEntryContent />
    </Suspense>
  );
}
