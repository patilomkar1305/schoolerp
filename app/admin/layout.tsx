"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/client-auth";
import { AdminSidebar } from "@/components/admin/AdminSidebar";
import { academicYearOf, academicYearOptions } from "@/lib/academic-year";
import { getStoredAcademicYear, setStoredAcademicYear } from "@/lib/api";
import { Loader2 } from "lucide-react";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [academicYear, setAcademicYear] = useState<string>(() => academicYearOf());

  useEffect(() => {
    setAcademicYear(getStoredAcademicYear(academicYearOf()));
  }, []);

  useEffect(() => {
    if (!loading && !user) {
      router.replace("/login");
    }
  }, [loading, user, router]);

  function handleYearChange(year: string) {
    setStoredAcademicYear(year);
    setAcademicYear(year);
    window.location.reload();
  }

  if (loading || !user) {
    return (
      <div className="flex h-screen items-center justify-center bg-secondary/30">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="flex h-screen overflow-hidden bg-secondary/30">
      <AdminSidebar
        role={user.role}
        userName={user.name}
        academicYear={academicYear}
        academicYears={academicYearOptions()}
        onAcademicYearChange={handleYearChange}
      />
      <main className="flex-1 overflow-y-auto p-8">{children}</main>
    </div>
  );
}
