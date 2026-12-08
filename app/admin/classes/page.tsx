"use client";

import { useCallback, useEffect, useState } from "react";
import { apiFetch, getStoredAcademicYear } from "@/lib/api";
import { academicYearOf } from "@/lib/academic-year";
import { ClassesManager } from "@/components/admin/ClassesManager";
import { ClassTeacherManager } from "@/components/admin/ClassTeacherManager";
import { SubjectTeacherManager } from "@/components/admin/SubjectTeacherManager";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface ClassesPayload {
  divisions: { id: string; className: string; section: string }[];
  classTeachers: { id: string; className: string; section: string; staffProfileId: string; teacherName: string }[];
  subjectTeachers: { id: string; className: string; section: string; subjectName: string; staffProfileId: string; teacherName: string }[];
  staff: { id: string; name: string; employeeCode: string }[];
}

export default function ClassesPage() {
  const [data, setData] = useState<ClassesPayload>({
    divisions: [],
    classTeachers: [],
    subjectTeachers: [],
    staff: [],
  });

  const load = useCallback(() => {
    const year = getStoredAcademicYear(academicYearOf());
    apiFetch<ClassesPayload>(`/api/admin/classes?year=${encodeURIComponent(year)}`)
      .then(setData)
      .catch(() => {});
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const classSections = data.divisions.map((d) => ({ className: d.className, section: d.section }));

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-2xl font-bold text-primary">Classes &amp; Assignments</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Manage class divisions, class teachers, and subject teacher assignments.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Class Divisions</CardTitle>
        </CardHeader>
        <CardContent>
          <ClassesManager divisions={data.divisions} onRefresh={load} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Class Teachers</CardTitle>
        </CardHeader>
        <CardContent>
          <ClassTeacherManager
            classSections={classSections}
            initialAssignments={data.classTeachers}
            teachingStaff={data.staff}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Subject Teachers</CardTitle>
        </CardHeader>
        <CardContent>
          <SubjectTeacherManager
            classSections={classSections}
            initialAssignments={data.subjectTeachers}
            teachingStaff={data.staff}
            knownSubjects={[]}
            onRefresh={load}
          />
        </CardContent>
      </Card>
    </div>
  );
}
