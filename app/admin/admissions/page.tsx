"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { apiFetch, getStoredAcademicYear } from "@/lib/api";
import { academicYearOf } from "@/lib/academic-year";
import { AdmissionStatus } from "@/lib/enums";
import { AdmissionsTable } from "@/components/admin/AdmissionsTable";

interface EnquiryRow {
  id: string;
  studentName: string;
  parentName: string;
  phone: string;
  appliedClass: string;
  status: AdmissionStatus;
  createdAt: string;
}

function AdmissionsContent() {
  const searchParams = useSearchParams();
  const statusParam = searchParams.get("status");
  const activeFilter: AdmissionStatus | "ALL" =
    statusParam === "ALL"
      ? "ALL"
      : statusParam && statusParam in AdmissionStatus
        ? (statusParam as AdmissionStatus)
        : AdmissionStatus.PENDING;

  const [enquiries, setEnquiries] = useState<EnquiryRow[]>([]);

  useEffect(() => {
    const year = getStoredAcademicYear(academicYearOf());
    apiFetch<{ items: EnquiryRow[] }>(`/api/admin/admissions?year=${encodeURIComponent(year)}`)
      .then((res) => setEnquiries(res.items))
      .catch(() => {});
  }, []);

  const filtered =
    activeFilter === "ALL" ? enquiries : enquiries.filter((e) => e.status === activeFilter);

  return (
    <div>
      <h1 className="font-display text-2xl font-bold text-primary">Admission Enquiries</h1>
      <p className="mt-1 text-sm text-muted-foreground">Review incoming leads and update their status.</p>

      <div className="mt-6">
        <AdmissionsTable
          key={activeFilter + ":" + filtered.length}
          initialEnquiries={filtered}
          activeFilter={activeFilter}
        />
      </div>
    </div>
  );
}

export default function AdmissionsPage() {
  return (
    <Suspense fallback={<div className="text-sm text-muted-foreground">Loading...</div>}>
      <AdmissionsContent />
    </Suspense>
  );
}
