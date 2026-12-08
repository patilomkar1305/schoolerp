"use client";

import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import {
  StaffDirectoryManager,
  type StaffDirectoryRow,
  type FieldDef,
  type DeletedFieldDef,
} from "@/components/admin/StaffDirectoryManager";

export default function StaffDirectoryPage() {
  const [data, setData] = useState<{
    staff: StaffDirectoryRow[];
    fieldDefs: FieldDef[];
    deletedFieldDefs: DeletedFieldDef[];
  }>({ staff: [], fieldDefs: [], deletedFieldDefs: [] });

  useEffect(() => {
    apiFetch<{
      staff: StaffDirectoryRow[];
      fieldDefs: FieldDef[];
      deletedFieldDefs: DeletedFieldDef[];
    }>("/api/admin/staff")
      .then(setData)
      .catch(() => {});
  }, []);

  return (
    <div>
      <h1 className="font-display text-2xl font-bold text-primary">Staff Directory</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Manage staff profiles and custom directory fields.
      </p>

      <div className="mt-6">
        <StaffDirectoryManager
          initialStaff={data.staff}
          initialFieldDefs={data.fieldDefs}
          initialDeletedFieldDefs={data.deletedFieldDefs}
        />
      </div>
    </div>
  );
}
