"use client";

import { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { apiFetch, getStoredAcademicYear } from "@/lib/api";
import { academicYearOf } from "@/lib/academic-year";
import { Gender } from "@/lib/enums";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2 } from "lucide-react";

const schema = z.object({
  admissionNo: z.string().min(1, "Required"),
  rollNo: z.string().optional(),
  firstName: z.string().min(1, "Required"),
  lastName: z.string().min(1, "Required"),
  gender: z.nativeEnum(Gender),
  dateOfBirth: z.string().min(1, "Required"),
  className: z.string().min(1, "Required"),
  section: z.string().min(1, "Required"),
  guardianName: z.string().min(1, "Required"),
  guardianPhone: z.string().min(10, "Enter a valid phone number"),
  guardianEmail: z.string().email().optional().or(z.literal("")),
  address: z.string().optional(),
});

type FormValues = z.infer<typeof schema>;

export interface EditableStudent extends Omit<FormValues, "dateOfBirth"> {
  id: string;
  dateOfBirth: string; // yyyy-mm-dd for the date input
}

interface StudentFormProps {
  student?: EditableStudent | null;
  onSuccess: () => void;
}

export function StudentForm({ student, onSuccess }: StudentFormProps) {
  const [error, setError] = useState<string | null>(null);
  const isEdit = !!student;

  // Classes/divisions must exist (created in Admin → Classes) before a
  // student can be enrolled into one — fetched here instead of free-typed.
  const [divisions, setDivisions] = useState<{ className: string; section: string }[]>([]);
  useEffect(() => {
    apiFetch<{ divisions: { className: string; section: string }[] }>("/api/admin/classes")
      .then((res) => setDivisions(res.divisions))
      .catch(() => {});
  }, []);

  const classNames = useMemo(
    () => [...new Set(divisions.map((d) => d.className))],
    [divisions]
  );

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: student ?? { gender: Gender.MALE },
  });

  const selectedClassName = watch("className");
  const sectionsForClass = useMemo(
    () => divisions.filter((d) => d.className === selectedClassName).map((d) => d.section),
    [divisions, selectedClassName]
  );

  async function onSubmit(values: FormValues) {
    setError(null);
    try {
      const academicYear = getStoredAcademicYear(academicYearOf());
      const payload = { ...values, academicYear, dateOfBirth: values.dateOfBirth };
      if (isEdit && student) {
        await apiFetch(`/api/admin/students/${student.id}`, {
          method: "PUT",
          body: JSON.stringify(payload),
        });
      } else {
        await apiFetch("/api/admin/students", {
          method: "POST",
          body: JSON.stringify(payload),
        });
      }
      onSuccess();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save student.");
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="admissionNo">Admission No.</Label>
          <Input id="admissionNo" {...register("admissionNo")} disabled={isEdit} />
          {errors.admissionNo && <p className="mt-1 text-xs text-destructive">{errors.admissionNo.message}</p>}
        </div>
        <div>
          <Label htmlFor="rollNo">Roll No.</Label>
          <Input id="rollNo" {...register("rollNo")} />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="firstName">First Name</Label>
          <Input id="firstName" {...register("firstName")} />
          {errors.firstName && <p className="mt-1 text-xs text-destructive">{errors.firstName.message}</p>}
        </div>
        <div>
          <Label htmlFor="lastName">Last Name</Label>
          <Input id="lastName" {...register("lastName")} />
          {errors.lastName && <p className="mt-1 text-xs text-destructive">{errors.lastName.message}</p>}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="gender">Gender</Label>
          <select id="gender" {...register("gender")} className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm">
            {Object.values(Gender).map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>
        </div>
        <div>
          <Label htmlFor="dateOfBirth">Date of Birth</Label>
          <Input id="dateOfBirth" type="date" {...register("dateOfBirth")} />
          {errors.dateOfBirth && <p className="mt-1 text-xs text-destructive">{errors.dateOfBirth.message}</p>}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="className">Class</Label>
          <select
            id="className"
            {...register("className")}
            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
          >
            <option value="">Select class</option>
            {classNames.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          {errors.className && <p className="mt-1 text-xs text-destructive">{errors.className.message}</p>}
          {classNames.length === 0 && (
            <p className="mt-1 text-xs text-muted-foreground">
              No classes exist yet — add one in Admin → Classes first.
            </p>
          )}
        </div>
        <div>
          <Label htmlFor="section">Section</Label>
          <select
            id="section"
            {...register("section")}
            disabled={!selectedClassName}
            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm disabled:opacity-50"
          >
            <option value="">Select section</option>
            {sectionsForClass.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
          {errors.section && <p className="mt-1 text-xs text-destructive">{errors.section.message}</p>}
        </div>
      </div>

      <div>
        <Label htmlFor="guardianName">Guardian Name</Label>
        <Input id="guardianName" {...register("guardianName")} />
        {errors.guardianName && <p className="mt-1 text-xs text-destructive">{errors.guardianName.message}</p>}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="guardianPhone">Guardian Phone</Label>
          <Input id="guardianPhone" {...register("guardianPhone")} />
          {errors.guardianPhone && <p className="mt-1 text-xs text-destructive">{errors.guardianPhone.message}</p>}
        </div>
        <div>
          <Label htmlFor="guardianEmail">Guardian Email</Label>
          <Input id="guardianEmail" {...register("guardianEmail")} />
          {errors.guardianEmail && <p className="mt-1 text-xs text-destructive">{errors.guardianEmail.message}</p>}
        </div>
      </div>

      <div>
        <Label htmlFor="address">Address</Label>
        <Input id="address" {...register("address")} />
      </div>

      {error && <p className="text-sm text-destructive">{error}</p>}

      <Button type="submit" className="w-full" disabled={isSubmitting}>
        {isSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
        {isEdit ? "Save Changes" : "Create Student"}
      </Button>
    </form>
  );
}