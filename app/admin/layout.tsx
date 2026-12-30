"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/client-auth";
import { AdminSidebar } from "@/components/admin/AdminSidebar";
import { academicYearOf, academicYearOptions } from "@/lib/academic-year";
import { getStoredAcademicYear, setStoredAcademicYear } from "@/lib/api";
import { GraduationCap, Loader2, Menu } from "lucide-react";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [academicYear, setAcademicYear] = useState<string>(() => academicYearOf());
  const [sidebarOpen, setSidebarOpen] = useState(false);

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
    <div className="flex min-h-screen flex-col bg-secondary/30 lg:h-screen lg:flex-row lg:overflow-hidden">
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-border bg-primary px-4 py-3 text-primary-foreground lg:hidden">
        <div className="flex items-center gap-2">
          <GraduationCap className="h-5 w-5 text-accent" />
          <span className="font-display text-base font-semibold">School ERP</span>
        </div>
        <button
          type="button"
          onClick={() => setSidebarOpen(true)}
          aria-label="Open admin navigation"
          className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-primary-foreground/20 text-primary-foreground hover:bg-primary-foreground/10"
        >
          <Menu className="h-5 w-5" />
        </button>
      </header>

      <AdminSidebar
        role={user.role}
        userName={user.name}
        academicYear={academicYear}
        academicYears={academicYearOptions()}
        onAcademicYearChange={handleYearChange}
        mobileOpen={sidebarOpen}
        onMobileClose={() => setSidebarOpen(false)}
      />
      <main className="min-w-0 flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">{children}</main>
    </div>
  );
}
