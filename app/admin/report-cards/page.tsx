"use client";

import { useEffect, useState } from "react";
import { apiFetch, getStoredAcademicYear } from "@/lib/api";
import { academicYearOf } from "@/lib/academic-year";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Download, Loader2, Printer } from "lucide-react";

interface SubjectCol {
  id: string;
  subjectName: string;
  maxMarks: number;
  passMarks: number;
}

interface ReportRow {
  student: {
    id: string;
    admissionNo: string;
    firstName: string;
    lastName: string;
    rollNo: string | null;
  };
  subjectMarks: {
    subjectId: string;
    subjectName: string;
    maxMarks: number;
    marksObtained: number | null;
    grade: string | null;
    passed: boolean | null;
  }[];
  totalObtained: number;
  totalMax: number;
  percentage: number;
  overallGrade: string;
  resultStatus: "PASS" | "FAIL" | "PENDING";
}

export default function ReportCardsPage() {
  const [examinations, setExaminations] = useState<{ id: string; name: string }[]>([]);
  const [divisions, setDivisions] = useState<{ className: string; section: string }[]>([]);
  const [examinationId, setExaminationId] = useState("");
  const [className, setClassName] = useState("");
  const [section, setSection] = useState("");
  const [loading, setLoading] = useState(false);
  const [subjects, setSubjects] = useState<SubjectCol[]>([]);
  const [rows, setRows] = useState<ReportRow[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const year = getStoredAcademicYear(academicYearOf());
    Promise.all([
      apiFetch<{ items: { id: string; name: string }[] }>(`/api/admin/examinations?year=${encodeURIComponent(year)}`),
      apiFetch<{ divisions: { className: string; section: string }[] }>(`/api/admin/classes?year=${encodeURIComponent(year)}`),
    ])
      .then(([exRes, clsRes]) => {
        setExaminations(exRes.items);
        setDivisions(clsRes.divisions);
      })
      .catch(() => {});
  }, []);

  const classes = Array.from(new Set(divisions.map((d) => d.className)));
  const sections = divisions.filter((d) => d.className === className).map((d) => d.section);

  async function handleLoad() {
    if (!examinationId || !className || !section) return;
    setLoading(true);
    try {
      const qs = new URLSearchParams({ examinationId, className, section });
      const res = await apiFetch<{ subjects: SubjectCol[]; rows: ReportRow[] }>(
        `/api/admin/report-cards?${qs.toString()}`
      );
      setSubjects(res.subjects);
      setRows(res.rows);
      setLoaded(true);
    } finally {
      setLoading(false);
    }
  }

  function handleExportCsv() {
    const headers = [
      "Roll No",
      "Admission No",
      "Student Name",
      ...subjects.map((s) => `${s.subjectName} (/${s.maxMarks})`),
      "Total Obtained",
      "Total Max",
      "Percentage",
      "Grade",
      "Result",
    ];
    const escape = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const lines = [
      headers.map(escape).join(","),
      ...rows.map((r) =>
        [
          r.student.rollNo ?? "",
          r.student.admissionNo,
          `${r.student.firstName} ${r.student.lastName}`,
          ...r.subjectMarks.map((sm) => (sm.marksObtained !== null ? sm.marksObtained : "")),
          r.totalObtained,
          r.totalMax,
          `${r.percentage}%`,
          r.overallGrade,
          r.resultStatus,
        ]
          .map(escape)
          .join(",")
      ),
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `report-cards-${className}-${section}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-primary">Report Cards &amp; Results</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          View class-wise examination tabulation sheets, grades, and export results.
        </p>
      </div>

      <div className="flex flex-wrap items-end gap-3 print:hidden">
        <select
          value={examinationId}
          onChange={(e) => {
            setExaminationId(e.target.value);
            setLoaded(false);
          }}
          className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm sm:w-56"
        >
          <option value="">Select examination</option>
          {examinations.map((e) => (
            <option key={e.id} value={e.id}>
              {e.name}
            </option>
          ))}
        </select>

        <select
          value={className}
          onChange={(e) => {
            setClassName(e.target.value);
            setSection("");
            setLoaded(false);
          }}
          className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm sm:w-36"
        >
          <option value="">Select class</option>
          {classes.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>

        <select
          value={section}
          disabled={!className}
          onChange={(e) => {
            setSection(e.target.value);
            setLoaded(false);
          }}
          className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm disabled:opacity-50 sm:w-36"
        >
          <option value="">Select division</option>
          {sections.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>

        <Button type="button" onClick={handleLoad} disabled={loading || !examinationId || !className || !section}>
          {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          Load Results
        </Button>

        {loaded && rows.length > 0 && (
          <>
            <Button type="button" variant="outline" onClick={handleExportCsv}>
              <Download className="mr-2 h-4 w-4" /> Export CSV
            </Button>
            <Button type="button" variant="outline" onClick={() => window.print()}>
              <Printer className="mr-2 h-4 w-4" /> Print
            </Button>
          </>
        )}
      </div>

      {loaded && (
        <Card>
          <CardContent className="overflow-x-auto p-0">
            <table className="w-full min-w-[700px] text-sm">
              <thead className="border-b border-border bg-secondary/50 text-left text-xs uppercase text-muted-foreground">
                <tr>
                  <th className="px-4 py-3">Roll</th>
                  <th className="px-4 py-3">Student</th>
                  {subjects.map((s) => (
                    <th key={s.id} className="px-4 py-3">
                      {s.subjectName} <span className="font-normal">/{s.maxMarks}</span>
                    </th>
                  ))}
                  <th className="px-4 py-3">Total</th>
                  <th className="px-4 py-3">%</th>
                  <th className="px-4 py-3">Grade</th>
                  <th className="px-4 py-3">Result</th>
                </tr>
              </thead>
              <tbody>
                {rows.length === 0 ? (
                  <tr>
                    <td colSpan={6 + subjects.length} className="px-4 py-8 text-center text-muted-foreground">
                      No students enrolled in Class {className} - {section} for this academic year.
                    </td>
                  </tr>
                ) : (
                  rows.map((r) => (
                    <tr key={r.student.id} className="border-b border-border last:border-0">
                      <td className="px-4 py-2.5">{r.student.rollNo ?? "—"}</td>
                      <td className="px-4 py-2.5 font-medium text-primary">
                        {r.student.firstName} {r.student.lastName}
                      </td>
                      {r.subjectMarks.map((sm) => (
                        <td
                          key={sm.subjectId}
                          className={`px-4 py-2.5 ${sm.passed === false ? "font-medium text-destructive" : ""}`}
                        >
                          {sm.marksObtained !== null ? sm.marksObtained : "—"}
                        </td>
                      ))}
                      <td className="px-4 py-2.5 font-medium">
                        {r.totalMax > 0 ? `${r.totalObtained}/${r.totalMax}` : "—"}
                      </td>
                      <td className="px-4 py-2.5">{r.totalMax > 0 ? `${r.percentage}%` : "—"}</td>
                      <td className="px-4 py-2.5 font-medium">{r.overallGrade}</td>
                      <td className="px-4 py-2.5">
                        <span
                          className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                            r.resultStatus === "PASS"
                              ? "bg-green-100 text-green-800"
                              : r.resultStatus === "FAIL"
                                ? "bg-red-100 text-red-800"
                                : "bg-secondary text-muted-foreground"
                          }`}
                        >
                          {r.resultStatus}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
