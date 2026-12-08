"use client";

import { useState, useEffect } from "react";
import { apiFetch } from "@/lib/api";
import { Role } from "@/lib/enums";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Modal } from "@/components/ui/modal";
import { formatDate } from "@/lib/utils";
import { Loader2, Pencil, Plus, X } from "lucide-react";

const ROLE_LABEL: Record<Role, string> = {
  PRINCIPAL: "Admin",
  ADMIN_STAFF: "Admin",
  TEACHING_STAFF: "Admin",
  NON_TEACHING_STAFF: "Admin",
};

export interface StaffDirectoryRow {
  userId: string;
  employeeCode: string;
  name: string;
  email: string;
  role: Role;
  designation: string;
  department: string | null;
  qualification: string | null;
  phone: string | null;
  address: string | null;
  dateOfBirth: string | null; // ISO
  dateOfJoining: string; // ISO
  bankAccountNo: string | null;
  bankIfsc: string | null;
  customFields: Record<string, string> | null;
}

export interface FieldDef {
  id: string;
  label: string;
}

export interface DeletedFieldDef {
  id: string;
  label: string;
  deletedAt: string;
}

export function StaffDirectoryManager({
  initialStaff,
  initialFieldDefs,
  initialDeletedFieldDefs,
}: {
  initialStaff: StaffDirectoryRow[];
  initialFieldDefs: FieldDef[];
  initialDeletedFieldDefs: DeletedFieldDef[];
}) {
  const [staff, setStaff] = useState(initialStaff);
  const [fieldDefs, setFieldDefs] = useState(initialFieldDefs);
  const [deletedFieldDefs, setDeletedFieldDefs] = useState(initialDeletedFieldDefs);
  useEffect(() => setStaff(initialStaff), [initialStaff]);
  useEffect(() => setFieldDefs(initialFieldDefs), [initialFieldDefs]);
  useEffect(() => setDeletedFieldDefs(initialDeletedFieldDefs), [initialDeletedFieldDefs]);
  const [editing, setEditing] = useState<StaffDirectoryRow | null>(null);
  const [newFieldLabel, setNewFieldLabel] = useState("");
  const [savingField, setSavingField] = useState(false);

  function handleSaved(updated: StaffDirectoryRow) {
    setStaff((prev) => prev.map((s) => (s.userId === updated.userId ? updated : s)));
    setEditing(null);
  }

  async function handleAddField(e: React.FormEvent) {
    e.preventDefault();
    if (!newFieldLabel.trim()) return;
    setSavingField(true);
    try {
      const field = await apiFetch<{ id: string; label: string }>("/api/admin/staff/fields", {
        method: "POST",
        body: JSON.stringify({ label: newFieldLabel }),
      });
      setFieldDefs((prev) => [...prev, { id: field.id, label: field.label }]);
      setDeletedFieldDefs((prev) => prev.filter((f) => f.id !== field.id));
      setNewFieldLabel("");
    } catch (err) {
      alert(err instanceof Error ? err.message : "Failed to add field.");
    } finally {
      setSavingField(false);
    }
  }

  async function handleRemoveField(id: string) {
    if (!confirm("Remove this field for every staff member? You can restore it within 30 days.")) return;
    const field = fieldDefs.find((f) => f.id === id);
    await apiFetch(`/api/admin/staff/fields/${id}`, { method: "DELETE" });
    setFieldDefs((prev) => prev.filter((f) => f.id !== id));
    if (field) {
      setDeletedFieldDefs((prev) => [{ ...field, deletedAt: new Date().toISOString() }, ...prev]);
    }
  }

  async function handleRestoreField(id: string) {
    const field = deletedFieldDefs.find((f) => f.id === id);
    await apiFetch(`/api/admin/staff/fields/${id}/restore`, { method: "POST" });
    setDeletedFieldDefs((prev) => prev.filter((f) => f.id !== id));
    if (field) {
      setFieldDefs((prev) => [...prev, { id: field.id, label: field.label }]);
    }
  }

  return (
    <div>
      {/* Global field definitions — these apply to EVERY staff member's profile,
          not just the one being edited, so a field only needs adding once. */}
      <div className="mb-4 rounded-lg border border-dashed border-border p-4">
        <p className="mb-2 text-sm font-medium text-primary">Profile Fields (applies to every staff member)</p>
        <div className="flex flex-wrap items-center gap-2">
          {fieldDefs.map((f) => (
            <span key={f.id} className="flex items-center gap-1 rounded-full bg-secondary px-3 py-1 text-xs">
              {f.label}
              <button onClick={() => handleRemoveField(f.id)} title="Remove this field for everyone">
                <X className="h-3 w-3 text-destructive" />
              </button>
            </span>
          ))}
          <form onSubmit={handleAddField} className="flex items-center gap-2">
            <Input
              value={newFieldLabel}
              onChange={(e) => setNewFieldLabel(e.target.value)}
              placeholder="New field name (e.g. Blood Group)"
              className="h-8 w-56 text-xs"
            />
            <Button type="submit" size="sm" variant="outline" disabled={savingField}>
              {savingField ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Plus className="h-3.5 w-3.5" />}
            </Button>
          </form>
        </div>
        {deletedFieldDefs.length > 0 && (
          <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-dashed border-border pt-3 text-xs text-muted-foreground">
            <span>Recently deleted (restorable for 30 days):</span>
            {deletedFieldDefs.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => handleRestoreField(f.id)}
                className="rounded-full border border-border bg-muted px-3 py-1 hover:text-accent"
              >
                {f.label} — Restore
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="overflow-hidden rounded-lg border border-border">
        <table className="w-full text-sm">
          <thead className="border-b border-border bg-secondary/50 text-left text-xs uppercase text-muted-foreground">
            <tr>
              <th className="px-4 py-3">Employee Code</th>
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">Role</th>
              <th className="px-4 py-3">Designation</th>
              <th className="px-4 py-3">Phone</th>
              <th className="px-4 py-3">Email</th>
              <th className="px-4 py-3">Joined</th>
              {fieldDefs.map((f) => (
                <th key={f.id} className="px-4 py-3">
                  {f.label}
                </th>
              ))}
              <th className="px-4 py-3"></th>
            </tr>
          </thead>
          <tbody>
            {staff.map((s) => (
              <tr key={s.userId} className="border-b border-border last:border-0">
                <td className="px-4 py-3">{s.employeeCode}</td>
                <td className="px-4 py-3 font-medium text-primary">{s.name}</td>
                <td className="px-4 py-3">{ROLE_LABEL[s.role]}</td>
                <td className="px-4 py-3">{s.designation}</td>
                <td className="px-4 py-3">{s.phone ?? "—"}</td>
                <td className="px-4 py-3">{s.email}</td>
                <td className="px-4 py-3">{formatDate(s.dateOfJoining)}</td>
                {fieldDefs.map((f) => (
                  <td key={f.id} className="px-4 py-3">
                    {s.customFields?.[f.label] ?? "—"}
                  </td>
                ))}
                <td className="px-4 py-3">
                  <button onClick={() => setEditing(s)} title="Edit">
                    <Pencil className="h-4 w-4 text-muted-foreground" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {editing && (
        <Modal open onClose={() => setEditing(null)} title={`Edit — ${editing.name}`}>
          <StaffProfileForm row={editing} fieldDefs={fieldDefs} onSaved={handleSaved} />
        </Modal>
      )}
    </div>
  );
}

function StaffProfileForm({
  row,
  fieldDefs,
  onSaved,
}: {
  row: StaffDirectoryRow;
  fieldDefs: FieldDef[];
  onSaved: (updated: StaffDirectoryRow) => void;
}) {
  const [designation, setDesignation] = useState(row.designation);
  const [department, setDepartment] = useState(row.department ?? "");
  const [qualification, setQualification] = useState(row.qualification ?? "");
  const [phone, setPhone] = useState(row.phone ?? "");
  const [address, setAddress] = useState(row.address ?? "");
  const [dateOfBirth, setDateOfBirth] = useState(row.dateOfBirth?.slice(0, 10) ?? "");
  const [bankAccountNo, setBankAccountNo] = useState(row.bankAccountNo ?? "");
  const [bankIfsc, setBankIfsc] = useState(row.bankIfsc ?? "");
  // One value per GLOBAL field definition — there is no per-person add/remove
  // here anymore; that's managed once, for everyone, above the table.
  const [fieldValues, setFieldValues] = useState<Record<string, string>>(
    Object.fromEntries(fieldDefs.map((f) => [f.label, row.customFields?.[f.label] ?? ""]))
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const customFields = Object.fromEntries(Object.entries(fieldValues).filter(([, v]) => v.trim() !== ""));
      await apiFetch(`/api/admin/staff/${row.userId}`, {
        method: "PUT",
        body: JSON.stringify({
          designation,
          department: department || undefined,
          qualification: qualification || undefined,
          phone: phone || undefined,
          address: address || undefined,
          dateOfBirth: dateOfBirth || undefined,
          bankAccountNo: bankAccountNo || undefined,
          bankIfsc: bankIfsc || undefined,
          customFields: Object.keys(customFields).length > 0 ? customFields : undefined,
        }),
      });
      onSaved({
        ...row,
        designation,
        department: department || null,
        qualification: qualification || null,
        phone: phone || null,
        address: address || null,
        dateOfBirth: dateOfBirth ? new Date(dateOfBirth).toISOString() : null,
        bankAccountNo: bankAccountNo || null,
        bankIfsc: bankIfsc || null,
        customFields: Object.keys(customFields).length > 0 ? customFields : null,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <div>
        <Label>Role</Label>
        {/* Role is set when the login account was created (Staff Accounts) and isn't
            editable here — Designation below is the free-text detail, e.g. which
            subject a Teaching Staff member teaches. */}
        <p className="flex h-10 items-center rounded-md border border-input bg-secondary/40 px-3 text-sm text-muted-foreground">
          {ROLE_LABEL[row.role]}
        </p>
      </div>
      <div>
        <Label htmlFor="sd-designation">Designation (e.g. "Mathematics Teacher")</Label>
        <Input id="sd-designation" required value={designation} onChange={(e) => setDesignation(e.target.value)} />
      </div>
      <div>
        <Label htmlFor="sd-department">Department</Label>
        <Input id="sd-department" value={department} onChange={(e) => setDepartment(e.target.value)} />
      </div>
      <div>
        <Label htmlFor="sd-qualification">Qualification</Label>
        <Input id="sd-qualification" value={qualification} onChange={(e) => setQualification(e.target.value)} />
      </div>
      <div>
        <Label htmlFor="sd-phone">Phone</Label>
        <Input id="sd-phone" value={phone} onChange={(e) => setPhone(e.target.value)} />
      </div>
      <div>
        <Label htmlFor="sd-dob">Date of Birth</Label>
        <Input id="sd-dob" type="date" value={dateOfBirth} onChange={(e) => setDateOfBirth(e.target.value)} />
      </div>
      <div>
        <Label htmlFor="sd-address">Address</Label>
        <Input id="sd-address" value={address} onChange={(e) => setAddress(e.target.value)} />
      </div>
      <div>
        <Label htmlFor="sd-bank-account">Bank Account No.</Label>
        <Input id="sd-bank-account" value={bankAccountNo} onChange={(e) => setBankAccountNo(e.target.value)} />
      </div>
      <div>
        <Label htmlFor="sd-bank-ifsc">Bank IFSC</Label>
        <Input id="sd-bank-ifsc" value={bankIfsc} onChange={(e) => setBankIfsc(e.target.value)} />
      </div>

      {fieldDefs.length > 0 && (
        <div className="space-y-3 border-t border-border pt-3">
          {fieldDefs.map((f) => (
            <div key={f.id}>
              <Label htmlFor={`sd-cf-${f.id}`}>{f.label}</Label>
              <Input
                id={`sd-cf-${f.id}`}
                value={fieldValues[f.label] ?? ""}
                onChange={(e) => setFieldValues((prev) => ({ ...prev, [f.label]: e.target.value }))}
              />
            </div>
          ))}
        </div>
      )}

      {error && <p className="text-sm text-destructive">{error}</p>}

      <Button type="submit" disabled={saving}>
        {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
        Save Changes
      </Button>
    </form>
  );
}