"use client";

import { useState } from "react";
import { apiFetch, getStoredAcademicYear } from "@/lib/api";
import { academicYearOf } from "@/lib/academic-year";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Loader2, X } from "lucide-react";

interface SubjectAssignment {
  id: string;
  className: string;
  section: string;
  subjectName: string;
  staffProfileId: string;
  teacherName: string;
}

export function SubjectTeacherManager({
  classSections,
  initialAssignments,
  teachingStaff,
  knownSubjects,
  onRefresh,
}: {
  classSections: { className: string; section: string }[];
  initialAssignments: SubjectAssignment[];
  teachingStaff: { id: string; name: string; employeeCode: string }[];
  knownSubjects: string[];
  onRefresh?: () => void;
}) {
  const [classKey, setClassKey] = useState(""); // "10|B"
  const [subjectName, setSubjectName] = useState("");
  const [staffProfileId, setStaffProfileId] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const [className, section] = classKey.split("|");
      const academicYear = getStoredAcademicYear(academicYearOf());
      await apiFetch("/api/admin/classes/subject-teacher", {
        method: "PUT",
        body: JSON.stringify({ academicYear, className, section, subjectName, staffProfileId }),
      });
      setSubjectName("");
      onRefresh?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to assign teacher.");
    } finally {
      setSaving(false);
    }
  }

  async function handleRemove(id: string) {
    setError(null);
    try {
      await apiFetch(`/api/admin/classes/subject-teacher/${id}`, { method: "DELETE" });
      onRefresh?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to remove assignment.");
    }
  }

  if (classSections.length === 0) {
    return <p className="text-sm text-muted-foreground">No classes yet — add one above first.</p>;
  }

  return (
    <div className="space-y-4">
      <form onSubmit={handleAdd} className="flex flex-wrap items-end gap-3">
        <select
          value={classKey}
          onChange={(e) => setClassKey(e.target.value)}
          required
          className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm sm:w-40"
        >
          <option value="">Class – Division</option>
          {classSections.map((cs) => (
            <option key={`${cs.className}|${cs.section}`} value={`${cs.className}|${cs.section}`}>
              {cs.className} – {cs.section}
            </option>
          ))}
        </select>

        <Input
          value={subjectName}
          onChange={(e) => setSubjectName(e.target.value)}
          list="known-subjects"
          placeholder="Subject (e.g. Mathematics)"
          required
          className="w-full sm:w-56"
        />
        <datalist id="known-subjects">
          {knownSubjects.map((s) => (
            <option key={s} value={s} />
          ))}
        </datalist>

        <select
          value={staffProfileId}
          onChange={(e) => setStaffProfileId(e.target.value)}
          required
          className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm sm:w-56"
        >
          <option value="">Select teacher</option>
          {teachingStaff.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name} ({t.employeeCode})
            </option>
          ))}
        </select>

        <Button type="submit" disabled={saving}>
          {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          Assign
        </Button>
      </form>
      <p className="text-xs text-muted-foreground">
        Assigning a subject that already has a teacher in that class replaces the teacher. Teachers can only enter
        marks and add tests for the subjects and classes listed here.
      </p>

      {error && <p className="text-sm text-destructive">{error}</p>}

      <div className="overflow-x-auto rounded-lg border border-border">
        <table className="w-full min-w-[560px] text-sm">
          <thead className="border-b border-border bg-secondary/50 text-left text-xs uppercase text-muted-foreground">
            <tr>
              <th className="px-4 py-3">Class</th>
              <th className="px-4 py-3">Division</th>
              <th className="px-4 py-3">Subject</th>
              <th className="px-4 py-3">Teacher</th>
              <th className="px-4 py-3"></th>
            </tr>
          </thead>
          <tbody>
            {initialAssignments.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-muted-foreground">
                  No subject teachers assigned for this academic year yet.
                </td>
              </tr>
            ) : (
              initialAssignments.map((a) => (
                <tr key={a.id} className="border-b border-border last:border-0">
                  <td className="px-4 py-2">{a.className}</td>
                  <td className="px-4 py-2">{a.section}</td>
                  <td className="px-4 py-2">{a.subjectName}</td>
                  <td className="px-4 py-2">{a.teacherName}</td>
                  <td className="px-4 py-2">
                    <button onClick={() => handleRemove(a.id)} title="Remove assignment">
                      <X className="h-3.5 w-3.5 text-destructive" />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
