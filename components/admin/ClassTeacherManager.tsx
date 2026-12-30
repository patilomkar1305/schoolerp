"use client";

import { useState, useEffect } from "react";
import { apiFetch } from "@/lib/api";
import { getStoredAcademicYear } from "@/lib/api";
import { academicYearOf } from "@/lib/academic-year";
import { X } from "lucide-react";

interface ClassSection {
  className: string;
  section: string;
}

interface TeacherAssignment {
  id: string;
  className: string;
  section: string;
  staffProfileId: string;
  teacherName: string;
}

interface TeachingStaffOption {
  id: string;
  name: string;
  employeeCode: string;
}

export function ClassTeacherManager({
  classSections,
  initialAssignments,
  teachingStaff,
}: {
  classSections: ClassSection[];
  initialAssignments: TeacherAssignment[];
  teachingStaff: TeachingStaffOption[];
}) {
  const [assignments, setAssignments] = useState(initialAssignments);
  useEffect(() => setAssignments(initialAssignments), [initialAssignments]);
  const [savingKey, setSavingKey] = useState<string | null>(null);

  function assignmentFor(className: string, section: string) {
    return assignments.find((a) => a.className === className && a.section === section);
  }

  async function handleAssign(className: string, section: string, staffProfileId: string) {
    const key = `${className}-${section}`;
    if (!staffProfileId) return;
    setSavingKey(key);
    try {
      const academicYear = getStoredAcademicYear(academicYearOf());
      await apiFetch("/api/admin/classes/class-teacher", {
        method: "PUT",
        body: JSON.stringify({ academicYear, className, section, staffProfileId }),
      });
      const teacher = teachingStaff.find((t) => t.id === staffProfileId);
      setAssignments((prev) => [
        ...prev.filter((a) => !(a.className === className && a.section === section)),
        { id: `${className}-${section}`, className, section, staffProfileId, teacherName: teacher?.name ?? "" },
      ]);
    } finally {
      setSavingKey(null);
    }
  }

  async function handleRemove(id: string) {
    const row = assignments.find((a) => a.id === id);
    if (!row) return;
    const academicYear = getStoredAcademicYear(academicYearOf());
    await apiFetch("/api/admin/classes/class-teacher", {
      method: "PUT",
      body: JSON.stringify({ academicYear, className: row.className, section: row.section, staffProfileId: null }),
    });
    setAssignments((prev) => prev.filter((a) => a.id !== id));
  }

  if (classSections.length === 0) {
    return <p className="text-sm text-muted-foreground">No classes yet — add one above first.</p>;
  }

  return (
    <div className="overflow-x-auto rounded-lg border border-border">
      <table className="w-full min-w-[480px] text-sm">
        <thead className="border-b border-border bg-secondary/50 text-left text-xs uppercase text-muted-foreground">
          <tr>
            <th className="px-4 py-3">Class</th>
            <th className="px-4 py-3">Division</th>
            <th className="px-4 py-3">Class Teacher</th>
          </tr>
        </thead>
        <tbody>
          {classSections.map((cs) => {
            const key = `${cs.className}-${cs.section}`;
            const assignment = assignmentFor(cs.className, cs.section);
            return (
              <tr key={key} className="border-b border-border last:border-0">
                <td className="px-4 py-2">{cs.className}</td>
                <td className="px-4 py-2">{cs.section}</td>
                <td className="px-4 py-2">
                  <div className="flex items-center gap-2">
                    <select
                      value={assignment?.staffProfileId ?? ""}
                      disabled={savingKey === key}
                      onChange={(e) => handleAssign(cs.className, cs.section, e.target.value)}
                      className="h-8 w-56 rounded-md border border-input bg-background px-2 text-xs"
                    >
                      <option value="">Unassigned</option>
                      {teachingStaff.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.name} ({t.employeeCode})
                        </option>
                      ))}
                    </select>
                    {assignment && (
                      <button onClick={() => handleRemove(assignment.id)} title="Remove assignment">
                        <X className="h-3.5 w-3.5 text-destructive" />
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}