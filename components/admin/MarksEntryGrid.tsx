"use client";

import { useState } from "react";
import { apiFetch } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { computeGrade } from "@/lib/utils";
import { Loader2, Save } from "lucide-react";

interface StudentRow {
  id: string;
  name: string;
  rollNo: string | null;
  existingMark: { marksObtained: number; grade: string | null } | null;
}

interface MarksEntryGridProps {
  canEdit: boolean;
  examinationSubjectId: string;
  maxMarks: number;
  students: StudentRow[];
}

export function MarksEntryGrid({
  canEdit,
  examinationSubjectId,
  maxMarks,
  students,
  onSaved,
}: MarksEntryGridProps & { onSaved?: () => void }) {
  const [values, setValues] = useState<Record<string, string>>(
    Object.fromEntries(students.map((s) => [s.id, s.existingMark?.marksObtained?.toString() ?? ""]))
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  function handleChange(studentId: string, value: string) {
    setValues((prev) => ({ ...prev, [studentId]: value }));
  }

  async function handleSaveAll() {
    setSaving(true);
    setError(null);
    try {
      const entries = students
        .filter((s) => values[s.id] !== "" && values[s.id] !== undefined)
        .map((s) => ({
          studentId: s.id,
          examinationSubjectId,
          marksObtained: parseFloat(values[s.id]),
          maxMarks,
        }));

      if (entries.some((e) => e.marksObtained > maxMarks)) {
        throw new Error(`Marks cannot exceed the maximum of ${maxMarks}.`);
      }

      await apiFetch("/api/admin/marks/bulk", {
        method: "POST",
        body: JSON.stringify({ entries }),
      });
      setSuccess(true);
      onSaved?.();
      setTimeout(() => setSuccess(false), 2000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save marks.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <div className="overflow-x-auto rounded-lg border border-border">
        <table className="w-full min-w-[480px] text-sm">
          <thead className="border-b border-border bg-secondary/50 text-left text-xs uppercase text-muted-foreground">
            <tr>
              <th className="px-4 py-3">Roll No.</th>
              <th className="px-4 py-3">Student</th>
              <th className="px-4 py-3">Marks (/{maxMarks})</th>
              <th className="px-4 py-3">Grade</th>
            </tr>
          </thead>
          <tbody>
            {students.map((s) => {
              const raw = values[s.id] ?? "";
              const numeric = parseFloat(raw);
              const grade = !isNaN(numeric) && raw !== "" ? computeGrade(numeric, maxMarks) : "—";
              return (
                <tr key={s.id} className="border-b border-border last:border-0">
                  <td className="px-4 py-2">{s.rollNo ?? "—"}</td>
                  <td className="px-4 py-2 font-medium text-primary">{s.name}</td>
                  <td className="px-4 py-2">
                    <Input
                      type="number"
                      min={0}
                      max={maxMarks}
                      step="0.5"
                      disabled={!canEdit}
                      value={raw}
                      onChange={(e) => handleChange(s.id, e.target.value)}
                      className="h-9 w-24"
                    />
                  </td>
                  <td className="px-4 py-2 font-medium">{grade}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {canEdit && (
        <div className="mt-4 flex items-center gap-3">
          <Button onClick={handleSaveAll} disabled={saving}>
            {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
            Save All Marks
          </Button>
          {error && <p className="text-sm text-destructive">{error}</p>}
          {success && <p className="text-sm text-accent">Marks saved successfully.</p>}
        </div>
      )}
    </div>
  );
}