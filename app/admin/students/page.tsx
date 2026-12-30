"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { apiFetch, getStoredAcademicYear } from "@/lib/api";
import { academicYearOf } from "@/lib/academic-year";
import { StudentDirectoryClient, type StudentRow } from "@/components/admin/StudentDirectoryClient";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

function StudentDirectoryContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const className = searchParams.get("className") || "";
  const section = searchParams.get("section") || "";
  const search = searchParams.get("search") || "";

  const [students, setStudents] = useState<StudentRow[]>([]);
  const [filterClass, setFilterClass] = useState(className);
  const [filterSection, setFilterSection] = useState(section);
  const [filterSearch, setFilterSearch] = useState(search);

  const load = useCallback(() => {
    const year = getStoredAcademicYear(academicYearOf());
    const qs = new URLSearchParams({ year });
    if (className) qs.set("className", className);
    if (section) qs.set("section", section);
    if (search) qs.set("search", search);
    apiFetch<{ items: StudentRow[] }>(`/api/admin/students?${qs.toString()}`)
      .then((res) => setStudents(res.items))
      .catch(() => {});
  }, [className, section, search]);

  useEffect(() => {
    load();
  }, [load]);

  function handleFilter(e: React.FormEvent) {
    e.preventDefault();
    const qs = new URLSearchParams();
    if (filterClass.trim()) qs.set("className", filterClass.trim());
    if (filterSection.trim()) qs.set("section", filterSection.trim());
    if (filterSearch.trim()) qs.set("search", filterSearch.trim());
    router.push(`/admin/students?${qs.toString()}`);
  }

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-primary">Student Directory</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Filter by class, division, or name. Deactivated records are preserved permanently.
          </p>
        </div>

        <form onSubmit={handleFilter} className="flex flex-wrap gap-2">
          <Input value={filterClass} onChange={(e) => setFilterClass(e.target.value)} placeholder="Class" className="w-24" />
          <Input value={filterSection} onChange={(e) => setFilterSection(e.target.value)} placeholder="Section" className="w-24" />
          <Input value={filterSearch} onChange={(e) => setFilterSearch(e.target.value)} placeholder="Name or Adm #" className="w-44" />
          <Button type="submit" variant="outline">
            Filter
          </Button>
        </form>
      </div>

      <StudentDirectoryClient students={students} canEdit={true} onRefresh={load} />
    </div>
  );
}

export default function StudentDirectoryPage() {
  return (
    <Suspense fallback={<div className="text-sm text-muted-foreground">Loading...</div>}>
      <StudentDirectoryContent />
    </Suspense>
  );
}
