"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/lib/client-auth";
import { apiFetch, getStoredAcademicYear } from "@/lib/api";
import { academicYearOf } from "@/lib/academic-year";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatDate } from "@/lib/utils";
import { Users, Inbox, Bell, UserCog, ClipboardList, Mail } from "lucide-react";

interface DashboardData {
  academicYear?: string;
  stats: {
    studentCount: number;
    pendingEnquiries: number;
    publishedNotices: number;
    staffCount: number;
    unreadMessages?: number;
  };
  recentNotices: { id: string; title: string; isPublished: boolean; createdAt: string }[];
  recentEnquiries: { id: string; studentName: string; appliedClass: string; createdAt: string }[];
}

export default function AdminDashboardPage() {
  const { user } = useAuth();
  const [data, setData] = useState<DashboardData | null>(null);
  const [year, setYear] = useState(() => academicYearOf());

  useEffect(() => {
    const selectedYear = getStoredAcademicYear(academicYearOf());
    setYear(selectedYear);
    apiFetch<DashboardData>(`/api/admin/dashboard?year=${encodeURIComponent(selectedYear)}`)
      .then(setData)
      .catch(() => {});
  }, []);

  const firstName = user?.name.split(" ")[0] ?? "Admin";

  const statCards = data
    ? [
        { label: "Active Students", value: data.stats.studentCount, icon: Users },
        { label: "Pending Enquiries", value: data.stats.pendingEnquiries, icon: Inbox },
        { label: "Published Notices", value: data.stats.publishedNotices, icon: Bell },
        { label: "Staff Members", value: data.stats.staffCount, icon: UserCog },
        { label: "Unread Messages", value: data.stats.unreadMessages ?? 0, icon: Mail },
      ]
    : [];

  return (
    <div>
      <h1 className="font-display text-2xl font-bold text-primary">Welcome back, {firstName}</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Academic Year <span className="font-medium text-primary">{year}</span> — overview of your school.
      </p>

      {statCards.length > 0 && (
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {statCards.map((card) => (
            <Card key={card.label}>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">{card.label}</CardTitle>
                <card.icon className="h-4 w-4 text-accent" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-primary">{card.value}</div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {data && (data.recentNotices.length > 0 || data.recentEnquiries.length > 0) && (
        <div className="mt-8 grid gap-6 lg:grid-cols-2">
          {data.recentNotices.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Recent Notices</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {data.recentNotices.map((n) => (
                  <div key={n.id} className="flex items-start gap-2 text-sm">
                    <Bell className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                    <div>
                      <p className="font-medium text-primary">{n.title}</p>
                      <p className="text-xs text-muted-foreground">
                        {formatDate(n.createdAt)} · {n.isPublished ? "Published" : "Draft"}
                      </p>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}
          {data.recentEnquiries.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Pending Admission Enquiries</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {data.recentEnquiries.map((e) => (
                  <div key={e.id} className="flex items-start gap-2 text-sm">
                    <ClipboardList className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                    <div>
                      <p className="font-medium text-primary">{e.studentName}</p>
                      <p className="text-xs text-muted-foreground">
                        Class {e.appliedClass} · {formatDate(e.createdAt)}
                      </p>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}
