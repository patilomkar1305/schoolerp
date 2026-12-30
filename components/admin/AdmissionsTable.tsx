"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { apiFetch } from "@/lib/api";
import { AdmissionStatus } from "@/lib/enums";
import { formatDate } from "@/lib/utils";
import { Card, CardContent } from "@/components/ui/card";
import { Loader2 } from "lucide-react";

interface EnquiryRow {
  id: string;
  studentName: string;
  parentName: string;
  phone: string;
  appliedClass: string;
  status: AdmissionStatus;
  createdAt: string;
}

const STATUS_STYLES: Partial<Record<AdmissionStatus, string>> = {
  PENDING: "bg-yellow-100 text-yellow-800",
  CONTACTED: "bg-blue-100 text-blue-800",
  ADMITTED: "bg-green-100 text-green-800",
  REJECTED: "bg-red-100 text-red-800",
};

const FILTER_TABS: { label: string; value: AdmissionStatus | "ALL" }[] = [
  { label: "Pending", value: AdmissionStatus.PENDING },
  { label: "Contacted", value: AdmissionStatus.CONTACTED },
  { label: "All", value: "ALL" },
];

export function AdmissionsTable({
  initialEnquiries,
  activeFilter,
}: {
  initialEnquiries: EnquiryRow[];
  activeFilter: AdmissionStatus | "ALL";
}) {
  const router = useRouter();
  const [enquiries, setEnquiries] = useState(initialEnquiries);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  async function handleStatusChange(id: string, status: AdmissionStatus) {
    setUpdatingId(id);
    try {
      await apiFetch(`/api/admin/admissions/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });
      // If we're viewing a specific status filter and this enquiry just moved
      // away from it, remove it from view immediately rather than waiting for
      // a full reload — this is the "should filter out" behavior requested.
      setEnquiries((prev) =>
        prev
          .map((e) => (e.id === id ? { ...e, status } : e))
          .filter((e) => activeFilter === "ALL" || e.status === activeFilter)
      );
      router.refresh();
    } finally {
      setUpdatingId(null);
    }
  }

  return (
    <div>
      <div className="mb-4 inline-flex max-w-full flex-wrap gap-1 rounded-lg bg-secondary p-1">
        {FILTER_TABS.map((tab) => (
          <Link
            key={tab.value}
            href={`/admin/admissions?status=${tab.value}`}
            className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors sm:px-4 ${
              activeFilter === tab.value ? "bg-background text-primary shadow-sm" : "text-muted-foreground"
            }`}
          >
            {tab.label}
          </Link>
        ))}
      </div>

      <Card>
        <CardContent className="overflow-x-auto p-0">
          <table className="w-full min-w-[640px] text-sm">
            <thead className="border-b border-border bg-secondary/50 text-left text-xs uppercase text-muted-foreground">
              <tr>
                <th className="px-4 py-3">Student</th>
                <th className="px-4 py-3">Parent</th>
                <th className="px-4 py-3">Phone</th>
                <th className="px-4 py-3">Class</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Received</th>
              </tr>
            </thead>
            <tbody>
              {enquiries.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-muted-foreground">
                    No enquiries in this view.
                  </td>
                </tr>
              ) : (
                enquiries.map((e) => (
                  <tr key={e.id} className="border-b border-border last:border-0 hover:bg-secondary/30">
                    <td className="px-4 py-3 font-medium text-primary">{e.studentName}</td>
                    <td className="px-4 py-3">{e.parentName}</td>
                    <td className="px-4 py-3">{e.phone}</td>
                    <td className="px-4 py-3">{e.appliedClass}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <select
                          value={e.status}
                          disabled={updatingId === e.id}
                          onChange={(ev) => handleStatusChange(e.id, ev.target.value as AdmissionStatus)}
                          className={`rounded-full border-0 px-2 py-1 text-xs font-medium ${STATUS_STYLES[e.status]}`}
                        >
                          {Object.values(AdmissionStatus).map((s) => (
                            <option key={s} value={s}>
                              {s}
                            </option>
                          ))}
                        </select>
                        {updatingId === e.id && <Loader2 className="h-3.5 w-3.5 animate-spin text-muted-foreground" />}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs text-muted-foreground">{formatDate(e.createdAt)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  );
}