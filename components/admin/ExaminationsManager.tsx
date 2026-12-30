"use client";

import { useEffect, useState } from "react";
import { apiFetch, getStoredAcademicYear } from "@/lib/api";
import { academicYearOf } from "@/lib/academic-year";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatDate } from "@/lib/utils";
import { Loader2, Plus, Trash2, Pencil, ChevronDown, ChevronRight, X, Check } from "lucide-react";

interface ExamSubjectRow {
  id: string;
  subjectName: string;
  className: string;
  maxMarks: number;
  passMarks: number;
  examDate: string | null; // ISO
  customFields: Record<string, string> | null;
}

interface ExaminationRow {
  id: string;
  name: string;
  subjects: ExamSubjectRow[];
}

export function ExaminationsManager({ initialExaminations }: { initialExaminations: ExaminationRow[] }) {
  const [examinations, setExaminations] = useState(initialExaminations);
  useEffect(() => setExaminations(initialExaminations), [initialExaminations]);
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [editingRow, setEditingRow] = useState<{ examinationId: string; row: ExamSubjectRow } | null>(null);
  const [addingRowFor, setAddingRowFor] = useState<string | null>(null);

  // Classes must be created in Admin → Classes first — this is where the
  // class picker for a class/subject row gets its options from.
  const [classNames, setClassNames] = useState<string[]>([]);
  useEffect(() => {
    const year = getStoredAcademicYear(academicYearOf());
    apiFetch<{ divisions: { className: string }[] }>(`/api/admin/classes?year=${encodeURIComponent(year)}`)
      .then((res) => setClassNames(Array.from(new Set(res.divisions.map((d) => d.className)))))
      .catch(() => {});
  }, []);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const academicYear = getStoredAcademicYear(academicYearOf());
      const examination = await apiFetch<{ id: string }>("/api/admin/examinations", {
        method: "POST",
        body: JSON.stringify({ name, academicYear }),
      });
      setExaminations((prev) =>
        [{ id: examination.id, name, subjects: [] }, ...prev].sort((a, b) =>
          a.name.localeCompare(b.name)
        )
      );
      setName("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to add examination.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    if (!confirm("Delete this examination and everything configured under it?")) return;
    await apiFetch(`/api/admin/examinations/${id}`, { method: "DELETE" });
    setExaminations((prev) => prev.filter((e) => e.id !== id));
  }

  async function handleRemoveRow(examinationId: string, rowId: string) {
    try {
      await apiFetch(`/api/admin/examinations/subjects/${rowId}`, { method: "DELETE" });
      setExaminations((prev) =>
        prev.map((e) =>
          e.id === examinationId ? { ...e, subjects: e.subjects.filter((r) => r.id !== rowId) } : e
        )
      );
    } catch (err) {
      alert(err instanceof Error ? err.message : "Failed to remove.");
    }
  }

  function handleRowSaved(examinationId: string, row: ExamSubjectRow, isNew: boolean) {
    setExaminations((prev) =>
      prev.map((e) =>
        e.id === examinationId
          ? {
              ...e,
              subjects: isNew ? [...e.subjects, row] : e.subjects.map((r) => (r.id === row.id ? row : r)),
            }
          : e
      )
    );
    setAddingRowFor(null);
    setEditingRow(null);
  }

  return (
    <div className="space-y-6">
      <form onSubmit={handleAdd} className="flex gap-3 rounded-lg border border-dashed border-border p-4">
        <div className="flex-1">
          <Label htmlFor="exam-name">Examination Name</Label>
          <Input id="exam-name" required value={name} onChange={(e) => setName(e.target.value)} placeholder="Annual Exam" />
        </div>
        <div className="flex items-end">
          <Button type="submit" size="sm" disabled={saving}>
            {saving ? <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" /> : <Plus className="mr-2 h-3.5 w-3.5" />}
            Add Examination
          </Button>
        </div>
      </form>
      {error && <p className="text-sm text-destructive">{error}</p>}

      <div className="space-y-3">
        {examinations.length === 0 ? (
          <p className="text-sm text-muted-foreground">No examinations added yet.</p>
        ) : (
          examinations.map((exam) => {
            const isOpen = expanded === exam.id;
            const customFieldLabels = Array.from(
              new Set(exam.subjects.flatMap((r) => Object.keys(r.customFields ?? {})))
            );

            return (
              <div key={exam.id} className="rounded-lg border border-border">
                <div className="flex items-center justify-between px-4 py-3">
                  {renamingId === exam.id ? (
                    <ExamRenameForm
                      examination={exam}
                      onSaved={(updated) => {
                        setExaminations((prev) => prev.map((e) => (e.id === updated.id ? { ...e, name: updated.name } : e)));
                        setRenamingId(null);
                      }}
                      onCancel={() => setRenamingId(null)}
                    />
                  ) : (
                    <button
                      className="flex items-center gap-2 text-left"
                      onClick={() => setExpanded(isOpen ? null : exam.id)}
                    >
                      {isOpen ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                      <span className="font-medium text-primary">{exam.name}</span>
                      <span className="text-xs text-muted-foreground">
                        {exam.subjects.length} class/subject row{exam.subjects.length === 1 ? "" : "s"}
                      </span>
                    </button>
                  )}
                  {renamingId !== exam.id && (
                    <div className="flex items-center gap-3">
                      <button onClick={() => setRenamingId(exam.id)} title="Rename examination">
                        <Pencil className="h-4 w-4 text-muted-foreground" />
                      </button>
                      <button onClick={() => handleDelete(exam.id)} title="Delete examination">
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </button>
                    </div>
                  )}
                </div>

                {isOpen && (
                  <div className="border-t border-border p-4">
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead className="border-b border-border text-left text-xs uppercase text-muted-foreground">
                          <tr>
                            <th className="py-2 pr-3">Class</th>
                            <th className="py-2 pr-3">Subject</th>
                            <th className="py-2 pr-3">Max Marks</th>
                            <th className="py-2 pr-3">Min Marks</th>
                            <th className="py-2 pr-3">Date</th>
                            {customFieldLabels.map((label) => (
                              <th key={label} className="py-2 pr-3">
                                {label}
                              </th>
                            ))}
                            <th className="py-2"></th>
                          </tr>
                        </thead>
                        <tbody>
                          {exam.subjects.length === 0 ? (
                            <tr>
                              <td colSpan={6 + customFieldLabels.length} className="py-3 text-muted-foreground">
                                No classes/subjects added to this exam yet.
                              </td>
                            </tr>
                          ) : (
                            exam.subjects.map((row) => (
                              <tr key={row.id} className="border-b border-border last:border-0">
                                <td className="py-2 pr-3">{row.className}</td>
                                <td className="py-2 pr-3 font-medium text-primary">{row.subjectName}</td>
                                <td className="py-2 pr-3">{row.maxMarks}</td>
                                <td className="py-2 pr-3">{row.passMarks}</td>
                                <td className="py-2 pr-3">{row.examDate ? formatDate(row.examDate) : "—"}</td>
                                {customFieldLabels.map((label) => (
                                  <td key={label} className="py-2 pr-3">
                                    {row.customFields?.[label] ?? "—"}
                                  </td>
                                ))}
                                <td className="py-2">
                                  <div className="flex items-center gap-2">
                                    <button onClick={() => setEditingRow({ examinationId: exam.id, row })} title="Edit">
                                      <Pencil className="h-3.5 w-3.5 text-muted-foreground" />
                                    </button>
                                    <button onClick={() => handleRemoveRow(exam.id, row.id)} title="Remove">
                                      <Trash2 className="h-3.5 w-3.5 text-destructive" />
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>

                    {editingRow?.examinationId === exam.id ? (
                      <ExamSubjectRowForm
                        examinationId={exam.id}
                        classNames={classNames}
                        existing={editingRow.row}
                        onSaved={(row) => handleRowSaved(exam.id, row, false)}
                        onCancel={() => setEditingRow(null)}
                      />
                    ) : addingRowFor === exam.id ? (
                      <ExamSubjectRowForm
                        examinationId={exam.id}
                        classNames={classNames}
                        onSaved={(row) => handleRowSaved(exam.id, row, true)}
                        onCancel={() => setAddingRowFor(null)}
                      />
                    ) : (
                      <Button type="button" variant="outline" size="sm" className="mt-4" onClick={() => setAddingRowFor(exam.id)}>
                        <Plus className="mr-2 h-3.5 w-3.5" />
                        Add Class/Subject Row
                      </Button>
                    )}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

function ExamRenameForm({
  examination,
  onSaved,
  onCancel,
}: {
  examination: ExaminationRow;
  onSaved: (updated: { id: string; name: string }) => void;
  onCancel: () => void;
}) {
  const [name, setName] = useState(examination.name);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      await apiFetch(`/api/admin/examinations/${examination.id}`, {
        method: "PUT",
        body: JSON.stringify({ name }),
      });
      onSaved({ id: examination.id, name });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to rename.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-1 items-center gap-2">
      <Input autoFocus value={name} onChange={(e) => setName(e.target.value)} className="h-8 flex-1" />
      <button type="submit" disabled={saving} title="Save">
        {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4 text-accent" />}
      </button>
      <button type="button" onClick={onCancel} title="Cancel">
        <X className="h-4 w-4 text-muted-foreground" />
      </button>
      {error && <p className="text-xs text-destructive">{error}</p>}
    </form>
  );
}

function ExamSubjectRowForm({
  examinationId,
  classNames,
  existing,
  onSaved,
  onCancel,
}: {
  examinationId: string;
  classNames: string[];
  existing?: ExamSubjectRow;
  onSaved: (row: ExamSubjectRow) => void;
  onCancel: () => void;
}) {
  const [subjectName, setSubjectName] = useState(existing?.subjectName ?? "");
  const [className, setClassName] = useState(existing?.className ?? "");
  const [maxMarks, setMaxMarks] = useState(String(existing?.maxMarks ?? 100));
  const [passMarks, setPassMarks] = useState(String(existing?.passMarks ?? 35));
  const [examDate, setExamDate] = useState(existing?.examDate?.slice(0, 10) ?? "");
  const [fields, setFields] = useState<{ label: string; value: string }[]>(
    Object.entries(existing?.customFields ?? {}).map(([label, value]) => ({ label, value }))
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function addField() {
    setFields((prev) => [...prev, { label: "", value: "" }]);
  }
  function removeField(index: number) {
    setFields((prev) => prev.filter((_, i) => i !== index));
  }
  function updateField(index: number, key: "label" | "value", value: string) {
    setFields((prev) => prev.map((f, i) => (i === index ? { ...f, [key]: value } : f)));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const customFields = Object.fromEntries(
        fields.filter((f) => f.label.trim() !== "").map((f) => [f.label.trim(), f.value])
      );
      const input = {
        subjectName,
        className,
        maxMarks: Number(maxMarks),
        passMarks: Number(passMarks),
        examDate: examDate || undefined,
        customFields: Object.keys(customFields).length > 0 ? customFields : undefined,
      };
      let rowId = existing?.id;
      if (existing) {
        await apiFetch(`/api/admin/examinations/subjects/${existing.id}`, {
          method: "PUT",
          body: JSON.stringify(input),
        });
      } else {
        const res = await apiFetch<{ id: string }>("/api/admin/examinations/subjects", {
          method: "POST",
          body: JSON.stringify({ examinationId, ...input }),
        });
        rowId = res.id;
      }
      onSaved({
        id: rowId!,
        subjectName,
        className,
        maxMarks: Number(maxMarks),
        passMarks: Number(passMarks),
        examDate: examDate ? new Date(examDate).toISOString() : null,
        customFields: Object.keys(customFields).length > 0 ? customFields : null,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="mt-4 space-y-3 rounded-lg border border-dashed border-border p-3">
      <div className="grid gap-3 sm:grid-cols-5">
        <Input required placeholder="Subject name" value={subjectName} onChange={(e) => setSubjectName(e.target.value)} />
        <select
          required
          value={className}
          onChange={(e) => setClassName(e.target.value)}
          className="flex h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
        >
          <option value="">Select class</option>
          {classNames.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <Input type="number" min={1} placeholder="Max Marks" value={maxMarks} onChange={(e) => setMaxMarks(e.target.value)} />
        <Input type="number" min={0} placeholder="Min Marks" value={passMarks} onChange={(e) => setPassMarks(e.target.value)} />
        <Input type="date" value={examDate} onChange={(e) => setExamDate(e.target.value)} />
      </div>

      {classNames.length === 0 && (
        <p className="text-xs text-muted-foreground">No classes exist yet — add one in Admin → Classes first.</p>
      )}

      {fields.length > 0 && (
        <div className="space-y-2">
          {fields.map((f, i) => (
            <div key={i} className="flex gap-2">
              <Input
                placeholder="Field name (e.g. Invigilator)"
                value={f.label}
                onChange={(e) => updateField(i, "label", e.target.value)}
                className="flex-1"
              />
              <Input
                placeholder="Value"
                value={f.value}
                onChange={(e) => updateField(i, "value", e.target.value)}
                className="flex-1"
              />
              <button type="button" onClick={() => removeField(i)} title="Remove field">
                <X className="h-4 w-4 text-destructive" />
              </button>
            </div>
          ))}
        </div>
      )}

      <div className="flex items-center gap-3">
        <Button type="button" variant="outline" size="sm" onClick={addField}>
          <Plus className="mr-2 h-3.5 w-3.5" />
          Add Field
        </Button>
        <Button type="submit" size="sm" disabled={saving}>
          {saving ? <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" /> : <Plus className="mr-2 h-3.5 w-3.5" />}
          {existing ? "Save Changes" : "Add Row"}
        </Button>
        <Button type="button" variant="ghost" size="sm" onClick={onCancel}>
          Cancel
        </Button>
      </div>
      {error && <p className="text-sm text-destructive">{error}</p>}
    </form>
  );
}