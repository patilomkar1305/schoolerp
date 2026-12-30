"use client";

import { useState } from "react";
import { apiFetch, getStoredAcademicYear } from "@/lib/api";
import { academicYearOf, academicYearOptions } from "@/lib/academic-year";
import { Gender } from "@/lib/enums";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Modal } from "@/components/ui/modal";
import { StudentForm, type EditableStudent } from "@/components/admin/StudentForm";
import { Plus, Pencil, UserX, UserCheck, Loader2, Download } from "lucide-react";

export interface StudentRow {
  id: string;
  admissionNo: string;
  rollNo: string | null;
  firstName: string;
  lastName: string;
  gender: Gender;
  dateOfBirth: string; // ISO
  className: string;
  section: string;
  guardianName: string;
  guardianPhone: string;
  guardianEmail: string | null;
  address: string | null;
  isActive: boolean;
}

export function StudentDirectoryClient({
  students,
  canEdit,
  onRefresh,
}: {
  students: StudentRow[];
  canEdit: boolean;
  onRefresh?: () => void;
}) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState<StudentRow | null>(null);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [migrateClass, setMigrateClass] = useState("");
  const [migrateSection, setMigrateSection] = useState("");
  const [migrateToYear, setMigrateToYear] = useState(() => getStoredAcademicYear(academicYearOf()));
  const [migrating, setMigrating] = useState(false);
  const [migrateError, setMigrateError] = useState<string | null>(null);

  function openCreate() {
    setEditingStudent(null);
    setModalOpen(true);
  }

  function openEdit(student: StudentRow) {
    setEditingStudent(student);
    setModalOpen(true);
  }

  function handleSuccess() {
    setModalOpen(false);
    setEditingStudent(null);
    onRefresh?.();
  }

  async function handleToggleActive(student: StudentRow) {
    if (student.isActive) {
      if (!confirm("Deactivate this student? Their record is kept permanently and stays fully searchable — this just marks them inactive/alumni. It can be undone anytime.")) return;
      await apiFetch(`/api/admin/students/${student.id}/deactivate`, { method: "PATCH" });
    } else {
      await apiFetch(`/api/admin/students/${student.id}/reactivate`, { method: "PATCH" });
    }
    onRefresh?.();
  }

  function toggleSelected(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function toggleAllSelected() {
    setSelected((prev) => (prev.size === students.length ? new Set() : new Set(students.map((s) => s.id))));
  }

  async function handleMigrate() {
    if (!migrateClass.trim() || !migrateSection.trim()) return;
    setMigrating(true);
    setMigrateError(null);
    try {
      const fromYear = getStoredAcademicYear(academicYearOf());
      await apiFetch("/api/admin/students/migrate", {
        method: "POST",
        body: JSON.stringify({
          studentIds: Array.from(selected),
          fromYear,
          toYear: migrateToYear,
          toClassName: migrateClass.trim(),
          toSection: migrateSection.trim(),
        }),
      });
      setSelected(new Set());
      setMigrateClass("");
      setMigrateSection("");
      onRefresh?.();
    } catch (err) {
      setMigrateError(err instanceof Error ? err.message : "Failed to migrate students.");
    } finally {
      setMigrating(false);
    }
  }

  function handleExportCsv() {
    const headers = ["Admission No", "Roll No", "First Name", "Last Name", "Gender", "Class", "Section", "Guardian", "Phone", "Email"];
    const escape = (v: string | null | undefined) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const lines = [
      headers.join(","),
      ...students.map((s) =>
        [s.admissionNo, s.rollNo, s.firstName, s.lastName, s.gender, s.className, s.section, s.guardianName, s.guardianPhone, s.guardianEmail]
          .map(escape)
          .join(",")
      ),
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `students-${getStoredAcademicYear(academicYearOf())}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const editableStudent: EditableStudent | null = editingStudent
    ? {
        id: editingStudent.id,
        admissionNo: editingStudent.admissionNo,
        rollNo: editingStudent.rollNo ?? "",
        firstName: editingStudent.firstName,
        lastName: editingStudent.lastName,
        gender: editingStudent.gender,
        dateOfBirth: editingStudent.dateOfBirth.slice(0, 10),
        className: editingStudent.className,
        section: editingStudent.section,
        guardianName: editingStudent.guardianName,
        guardianPhone: editingStudent.guardianPhone,
        guardianEmail: editingStudent.guardianEmail ?? "",
        address: editingStudent.address ?? "",
      }
    : null;

  return (
    <div>
      {canEdit && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          {selected.size > 0 ? (
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2 rounded-lg border border-dashed border-border p-2">
                <span className="text-sm text-muted-foreground">{selected.size} selected — promote/move to</span>
                <select
                  value={migrateToYear}
                  onChange={(e) => setMigrateToYear(e.target.value)}
                  className="h-8 rounded-md border border-input bg-background px-2 text-sm"
                >
                  {academicYearOptions().map((y) => (
                    <option key={y} value={y}>
                      {y}
                    </option>
                  ))}
                </select>
                <Input value={migrateClass} onChange={(e) => setMigrateClass(e.target.value)} placeholder="Class" className="h-8 w-24 text-sm" />
                <Input value={migrateSection} onChange={(e) => setMigrateSection(e.target.value)} placeholder="Division" className="h-8 w-24 text-sm" />
                <Button type="button" size="sm" onClick={handleMigrate} disabled={migrating}>
                  {migrating ? <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" /> : null}
                  Apply
                </Button>
              </div>
              {migrateError && <p className="text-xs text-destructive">{migrateError}</p>}
            </div>
          ) : (
            <span />
          )}
          <div className="flex flex-wrap gap-2">
            {students.length > 0 && (
              <Button type="button" variant="outline" onClick={handleExportCsv}>
                <Download className="mr-2 h-4 w-4" /> Export CSV
              </Button>
            )}
            <Button onClick={openCreate}>
              <Plus className="mr-2 h-4 w-4" /> New Student
            </Button>
          </div>
        </div>
      )}

      <Card>
        <CardContent className="overflow-x-auto p-0">
          <table className="w-full min-w-[720px] text-sm">
            <thead className="border-b border-border bg-secondary/50 text-left text-xs uppercase text-muted-foreground">
              <tr>
                {canEdit && (
                  <th className="w-10 px-4 py-3">
                    <input
                      type="checkbox"
                      checked={students.length > 0 && selected.size === students.length}
                      onChange={toggleAllSelected}
                    />
                  </th>
                )}
                <th className="px-4 py-3">Admission No.</th>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Class</th>
                <th className="px-4 py-3">Roll No.</th>
                <th className="px-4 py-3">Guardian</th>
                <th className="px-4 py-3">Phone</th>
                <th className="px-4 py-3">Status</th>
                {canEdit && <th className="px-4 py-3"></th>}
              </tr>
            </thead>
            <tbody>
              {students.length === 0 ? (
                <tr>
                  <td colSpan={canEdit ? 9 : 7} className="px-4 py-8 text-center text-muted-foreground">
                    No students found.
                  </td>
                </tr>
              ) : (
                students.map((s) => (
                  <tr key={s.id} className="border-b border-border last:border-0 hover:bg-secondary/30">
                    {canEdit && (
                      <td className="px-4 py-3">
                        <input type="checkbox" checked={selected.has(s.id)} onChange={() => toggleSelected(s.id)} />
                      </td>
                    )}
                    <td className="px-4 py-3">{s.admissionNo}</td>
                    <td className="px-4 py-3 font-medium text-primary">
                      {s.firstName} {s.lastName}
                    </td>
                    <td className="px-4 py-3">
                      {s.className} - {s.section}
                    </td>
                    <td className="px-4 py-3">{s.rollNo ?? "—"}</td>
                    <td className="px-4 py-3">{s.guardianName}</td>
                    <td className="px-4 py-3">{s.guardianPhone}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2 py-1 text-xs font-medium ${
                          s.isActive ? "bg-green-100 text-green-800" : "bg-gray-100 text-gray-600"
                        }`}
                      >
                        {s.isActive ? "Active" : "Inactive"}
                      </span>
                    </td>
                    {canEdit && (
                      <td className="px-4 py-3">
                        <div className="flex gap-2">
                          <button onClick={() => openEdit(s)} title="Edit">
                            <Pencil className="h-4 w-4 text-muted-foreground hover:text-primary" />
                          </button>
                          <button
                            onClick={() => handleToggleActive(s)}
                            title={s.isActive ? "Deactivate" : "Reactivate"}
                          >
                            {s.isActive ? (
                              <UserX className="h-4 w-4 text-muted-foreground hover:text-destructive" />
                            ) : (
                              <UserCheck className="h-4 w-4 text-muted-foreground hover:text-accent" />
                            )}
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </CardContent>
      </Card>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editingStudent ? "Edit Student" : "New Student"}>
        <StudentForm student={editableStudent} onSuccess={handleSuccess} />
      </Modal>
    </div>
  );
}