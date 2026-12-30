import { Hono } from "hono";
import { z } from "zod";
import type { Bindings, Variables } from "../types";
import { authMiddleware } from "../lib/auth";
import { currentAcademicYear } from "../lib/schema";
import { computeGrade, createId } from "../lib/utils";

export const adminAcademicsRoutes = new Hono<{ Bindings: Bindings; Variables: Variables }>();
adminAcademicsRoutes.use("*", authMiddleware);

// ---- STAFF DIRECTORY ----
adminAcademicsRoutes.get("/staff", async (c) => {
  const [staffRes, fieldsRes, deletedFieldsRes] = await Promise.all([
    c.env.DB.prepare(
      `SELECT sp.*, u.name as userName, u.email as userEmail, u.role as userRole
       FROM staff_profiles sp
       JOIN users u ON u.id = sp.userId
       ORDER BY sp.employeeCode ASC`
    ).all(),
    c.env.DB.prepare(
      'SELECT id, label, "order" FROM staff_custom_field_definitions WHERE deletedAt IS NULL ORDER BY "order" ASC'
    ).all(),
    c.env.DB.prepare(
      "SELECT id, label, deletedAt FROM staff_custom_field_definitions WHERE deletedAt IS NOT NULL ORDER BY deletedAt DESC"
    ).all(),
  ]);

  const staff = staffRes.results.map((r) => {
    let customFields: Record<string, string> | null = null;
    if (typeof r.customFields === "string" && r.customFields) {
      try {
        customFields = JSON.parse(r.customFields);
      } catch {
        customFields = null;
      }
    }
    return {
      userId: r.userId,
      employeeCode: r.employeeCode,
      name: r.userName,
      email: r.userEmail,
      role: r.userRole,
      designation: r.designation,
      department: r.department,
      qualification: r.qualification,
      phone: r.phone,
      address: r.address,
      dateOfBirth: r.dateOfBirth,
      dateOfJoining: r.dateOfJoining,
      bankAccountNo: r.bankAccountNo,
      bankIfsc: r.bankIfsc,
      customFields,
    };
  });

  return c.json({
    staff,
    fieldDefs: fieldsRes.results,
    deletedFieldDefs: deletedFieldsRes.results,
  });
});

adminAcademicsRoutes.put("/staff/:userId", async (c) => {
  const userId = c.req.param("userId");
  const body = await c.req.json().catch(() => null);
  if (!body?.designation) return c.json({ error: "Designation is required" }, 400);

  await c.env.DB.prepare(
    `UPDATE staff_profiles
     SET designation = ?,
         department = ?,
         qualification = ?,
         phone = ?,
         address = ?,
         dateOfBirth = ?,
         bankAccountNo = ?,
         bankIfsc = ?,
         customFields = ?,
         updatedAt = datetime('now')
     WHERE userId = ?`
  )
    .bind(
      body.designation,
      body.department ?? null,
      body.qualification ?? null,
      body.phone ?? null,
      body.address ?? null,
      body.dateOfBirth ?? null,
      body.bankAccountNo ?? null,
      body.bankIfsc ?? null,
      body.customFields ? JSON.stringify(body.customFields) : null,
      userId
    )
    .run();

  return c.json({ ok: true });
});

adminAcademicsRoutes.post("/staff/fields", async (c) => {
  const body = await c.req.json().catch(() => null);
  const label = String(body?.label || "").trim();
  if (!label) return c.json({ error: "Field name is required." }, 400);

  const existing = await c.env.DB.prepare(
    "SELECT id, deletedAt FROM staff_custom_field_definitions WHERE label = ? LIMIT 1"
  )
    .bind(label)
    .first<{ id: string; deletedAt: string | null }>();

  if (existing && !existing.deletedAt) {
    return c.json({ error: "A field with this name already exists." }, 400);
  }
  if (existing && existing.deletedAt) {
    await c.env.DB.prepare("UPDATE staff_custom_field_definitions SET deletedAt = NULL WHERE id = ?")
      .bind(existing.id)
      .run();
    return c.json({ id: existing.id, label });
  }

  const countRow = await c.env.DB.prepare("SELECT COUNT(*) as cnt FROM staff_custom_field_definitions").first<{ cnt: number }>();
  const id = createId("fld");
  await c.env.DB.prepare('INSERT INTO staff_custom_field_definitions (id, label, "order") VALUES (?, ?, ?)')
    .bind(id, label, countRow?.cnt ?? 0)
    .run();
  return c.json({ id, label }, 201);
});

adminAcademicsRoutes.delete("/staff/fields/:id", async (c) => {
  await c.env.DB.prepare("UPDATE staff_custom_field_definitions SET deletedAt = datetime('now') WHERE id = ?")
    .bind(c.req.param("id"))
    .run();
  return c.json({ ok: true });
});

adminAcademicsRoutes.post("/staff/fields/:id/restore", async (c) => {
  await c.env.DB.prepare("UPDATE staff_custom_field_definitions SET deletedAt = NULL WHERE id = ?")
    .bind(c.req.param("id"))
    .run();
  return c.json({ ok: true });
});

// ---- CLASSES & ASSIGNMENTS ----
adminAcademicsRoutes.get("/classes", async (c) => {
  const year = c.req.query("year") || "2026-27";
  const [divisions, classTeachers, subjectTeachers, staff] = await Promise.all([
    c.env.DB.prepare("SELECT * FROM class_divisions ORDER BY className ASC, section ASC").all(),
    c.env.DB.prepare(
      `SELECT ct.*, u.name as teacherName
       FROM class_teachers ct
       JOIN staff_profiles sp ON sp.id = ct.staffProfileId
       JOIN users u ON u.id = sp.userId
       WHERE ct.academicYear = ?`
    )
      .bind(year)
      .all(),
    c.env.DB.prepare(
      `SELECT st.*, u.name as teacherName
       FROM subject_teachers st
       JOIN staff_profiles sp ON sp.id = st.staffProfileId
       JOIN users u ON u.id = sp.userId
       WHERE st.academicYear = ?`
    )
      .bind(year)
      .all(),
    c.env.DB.prepare(
      `SELECT sp.id, sp.employeeCode, u.name
       FROM staff_profiles sp
       JOIN users u ON u.id = sp.userId
       WHERE u.isActive = 1 AND u.deletedAt IS NULL
       ORDER BY u.name ASC`
    ).all(),
  ]);

  return c.json({
    divisions: divisions.results,
    classTeachers: classTeachers.results,
    subjectTeachers: subjectTeachers.results,
    staff: staff.results,
  });
});

adminAcademicsRoutes.post("/classes", async (c) => {
  const body = await c.req.json().catch(() => null);
  const className = String(body?.className || "").trim();
  const section = String(body?.section || "").trim();
  if (!className || !section) return c.json({ error: "Class and section are required." }, 400);

  const id = createId("cls");
  await c.env.DB.prepare("INSERT INTO class_divisions (id, className, section) VALUES (?, ?, ?)")
    .bind(id, className, section)
    .run();
  return c.json({ id }, 201);
});

adminAcademicsRoutes.delete("/classes/:id", async (c) => {
  await c.env.DB.prepare("DELETE FROM class_divisions WHERE id = ?").bind(c.req.param("id")).run();
  return c.json({ ok: true });
});

adminAcademicsRoutes.put("/classes/class-teacher", async (c) => {
  const body = await c.req.json().catch(() => null);
  const { academicYear = "2026-27", className, section, staffProfileId } = body || {};
  if (!className || !section) return c.json({ error: "Class and section required" }, 400);

  if (!staffProfileId) {
    await c.env.DB.prepare(
      "DELETE FROM class_teachers WHERE academicYear = ? AND className = ? AND section = ?"
    )
      .bind(academicYear, className, section)
      .run();
    return c.json({ ok: true });
  }

  await c.env.DB.prepare(
    `INSERT INTO class_teachers (id, academicYear, className, section, staffProfileId)
     VALUES (?, ?, ?, ?, ?)
     ON CONFLICT(academicYear, className, section) DO UPDATE SET staffProfileId = excluded.staffProfileId, updatedAt = datetime('now')`
  )
    .bind(createId("ct"), academicYear, className, section, staffProfileId)
    .run();

  return c.json({ ok: true });
});

adminAcademicsRoutes.put("/classes/subject-teacher", async (c) => {
  const body = await c.req.json().catch(() => null);
  const { academicYear = "2026-27", className, section, subjectName, staffProfileId } = body || {};
  if (!className || !section || !subjectName || !staffProfileId) {
    return c.json({ error: "All fields are required." }, 400);
  }

  await c.env.DB.prepare(
    `INSERT INTO subject_teachers (id, academicYear, className, section, subjectName, staffProfileId)
     VALUES (?, ?, ?, ?, ?, ?)
     ON CONFLICT(academicYear, className, section, subjectName) DO UPDATE SET staffProfileId = excluded.staffProfileId`
  )
    .bind(createId("st"), academicYear, className, section, subjectName.trim(), staffProfileId)
    .run();

  return c.json({ ok: true });
});

adminAcademicsRoutes.delete("/classes/subject-teacher/:id", async (c) => {
  await c.env.DB.prepare("DELETE FROM subject_teachers WHERE id = ?").bind(c.req.param("id")).run();
  return c.json({ ok: true });
});

// ---- EXAMINATIONS & MARKS ----
adminAcademicsRoutes.get("/examinations", async (c) => {
  const year = c.req.query("year") || currentAcademicYear();
  const [examsRes, subjectsRes] = await Promise.all([
    c.env.DB.prepare("SELECT * FROM examinations WHERE academicYear = ? ORDER BY createdAt DESC")
      .bind(year)
      .all(),
    c.env.DB.prepare(
      `SELECT es.*
       FROM examination_subjects es
       JOIN examinations e ON e.id = es.examinationId
       WHERE e.academicYear = ?
       ORDER BY es.className ASC, es.subjectName ASC`
    )
      .bind(year)
      .all(),
  ]);

  const exams = examsRes.results.map((exam) => ({
    ...exam,
    subjects: subjectsRes.results.filter((s) => s.examinationId === exam.id),
  }));
  return c.json({ items: exams });
});

adminAcademicsRoutes.post("/examinations", async (c) => {
  const body = await c.req.json().catch(() => null);
  const name = String(body?.name || "").trim();
  const academicYear = String(body?.academicYear || "2026-27").trim();
  if (!name) return c.json({ error: "Examination name is required." }, 400);

  const id = createId("exm");
  await c.env.DB.prepare("INSERT INTO examinations (id, name, academicYear) VALUES (?, ?, ?)")
    .bind(id, name, academicYear)
    .run();
  return c.json({ id }, 201);
});

adminAcademicsRoutes.delete("/examinations/:id", async (c) => {
  await c.env.DB.prepare("DELETE FROM examinations WHERE id = ?").bind(c.req.param("id")).run();
  return c.json({ ok: true });
});

adminAcademicsRoutes.put("/examinations/:id", async (c) => {
  const body = await c.req.json().catch(() => null);
  const name = String(body?.name || "").trim();
  if (!name) return c.json({ error: "Examination name is required." }, 400);
  await c.env.DB.prepare("UPDATE examinations SET name = ?, updatedAt = datetime('now') WHERE id = ?")
    .bind(name, c.req.param("id"))
    .run();
  return c.json({ id: c.req.param("id"), name });
});

adminAcademicsRoutes.post("/examinations/subjects", async (c) => {
  const body = await c.req.json().catch(() => null);
  const { examinationId, subjectName, className, maxMarks = 100, passMarks = 35, examDate } = body || {};
  if (!examinationId || !subjectName || !className) {
    return c.json({ error: "Examination, class, and subject are required." }, 400);
  }
  const id = createId("esub");
  await c.env.DB.prepare(
    `INSERT INTO examination_subjects (id, examinationId, subjectName, className, maxMarks, passMarks, examDate)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  )
    .bind(id, examinationId, subjectName.trim(), className.trim(), Number(maxMarks), Number(passMarks), examDate || null)
    .run();
  return c.json({ id }, 201);
});

adminAcademicsRoutes.delete("/examinations/subjects/:id", async (c) => {
  await c.env.DB.prepare("DELETE FROM examination_subjects WHERE id = ?").bind(c.req.param("id")).run();
  return c.json({ ok: true });
});

adminAcademicsRoutes.put("/examinations/subjects/:id", async (c) => {
  const body = await c.req.json().catch(() => null);
  const { subjectName, className, maxMarks = 100, passMarks = 35, examDate, customFields } = body || {};
  await c.env.DB.prepare(
    `UPDATE examination_subjects
     SET subjectName = COALESCE(?, subjectName),
         className = COALESCE(?, className),
         maxMarks = ?,
         passMarks = ?,
         examDate = ?,
         customFields = ?,
         updatedAt = datetime('now')
     WHERE id = ?`
  )
    .bind(
      subjectName?.trim() || null,
      className?.trim() || null,
      Number(maxMarks),
      Number(passMarks),
      examDate || null,
      customFields ? JSON.stringify(customFields) : null,
      c.req.param("id")
    )
    .run();
  return c.json({ ok: true });
});

adminAcademicsRoutes.get("/marks", async (c) => {
  const examinationId = c.req.query("examinationId");
  const className = c.req.query("className");
  const section = c.req.query("section");
  const examSubjectId = c.req.query("examSubjectId");

  if (!examinationId) return c.json({ options: [], students: [], selectedSubject: null });

  const exam = await c.env.DB.prepare("SELECT id, academicYear FROM examinations WHERE id = ? LIMIT 1")
    .bind(examinationId)
    .first<{ id: string; academicYear: string }>();
  if (!exam) return c.json({ options: [], students: [], selectedSubject: null });

  const [divisions, examSubjects] = await Promise.all([
    c.env.DB.prepare("SELECT * FROM class_divisions ORDER BY className ASC, section ASC").all(),
    c.env.DB.prepare("SELECT * FROM examination_subjects WHERE examinationId = ? ORDER BY subjectName ASC")
      .bind(examinationId)
      .all(),
  ]);

  const options = divisions.results.map((d) => ({
    className: d.className as string,
    section: d.section as string,
    subjects: examSubjects.results.filter((s) => s.className === d.className),
  }));

  let students: unknown[] = [];
  let selectedSubject: Record<string, unknown> | null = null;
  if (className && section && examSubjectId) {
    selectedSubject =
      (examSubjects.results.find((s) => s.id === examSubjectId && s.className === className) as Record<string, unknown>) ??
      null;
    if (selectedSubject) {
      const [stuRes, marksRes] = await Promise.all([
        c.env.DB.prepare(
          `SELECT s.*, se.className as className, se.section as section, se.rollNo as rollNo
           FROM student_enrollments se
           JOIN students s ON s.id = se.studentId
           WHERE se.academicYear = ? AND se.className = ? AND se.section = ? AND s.isActive = 1
           ORDER BY se.rollNo ASC, s.firstName ASC`
        )
          .bind(exam.academicYear, className, section)
          .all(),
        c.env.DB.prepare("SELECT * FROM marks WHERE examinationSubjectId = ?").bind(examSubjectId).all(),
      ]);
      students = stuRes.results.map((stu) => ({
        ...stu,
        marks: marksRes.results.filter((m) => m.studentId === stu.id),
      }));
    }
  }

  return c.json({ options, students, selectedSubject });
});

adminAcademicsRoutes.post("/marks/bulk", async (c) => {
  const body = await c.req.json().catch(() => null);
  const schema = z.object({
    entries: z
      .array(
        z.object({
          studentId: z.string().min(1),
          examinationSubjectId: z.string().min(1),
          marksObtained: z.coerce.number().min(0),
          maxMarks: z.coerce.number().positive(),
          remarks: z.string().optional().nullable(),
        })
      )
      .min(1, "No mark entries provided."),
  });
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: parsed.error.issues[0]?.message ?? "Invalid marks payload." }, 400);
  }

  const entries = parsed.data.entries;
  const user = c.get("user");
  const subjectId = entries[0].examinationSubjectId;
  const subjectRow = await c.env.DB.prepare(
    "SELECT maxMarks FROM examination_subjects WHERE id = ? LIMIT 1"
  )
    .bind(subjectId)
    .first<{ maxMarks: number }>();

  const maxAllowed = subjectRow?.maxMarks ?? entries[0].maxMarks;
  if (entries.some((e) => e.marksObtained > maxAllowed)) {
    return c.json({ error: `Marks cannot exceed maximum of ${maxAllowed}.` }, 400);
  }

  const stmts = entries.map((e) => {
    const grade = computeGrade(e.marksObtained, maxAllowed);
    return c.env.DB.prepare(
      `INSERT INTO marks (id, studentId, examinationSubjectId, marksObtained, grade, remarks, enteredById)
       VALUES (?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(studentId, examinationSubjectId) DO UPDATE
       SET marksObtained = excluded.marksObtained,
           grade = excluded.grade,
           remarks = excluded.remarks,
           enteredById = excluded.enteredById,
           updatedAt = datetime('now')`
    ).bind(createId("mrk"), e.studentId, e.examinationSubjectId, e.marksObtained, grade, e.remarks ?? null, user.id);
  });

  await c.env.DB.batch(stmts);
  return c.json({ ok: true });
});

adminAcademicsRoutes.get("/report-cards", async (c) => {
  const examinationId = c.req.query("examinationId");
  const className = c.req.query("className");
  const section = c.req.query("section");
  if (!examinationId || !className || !section) {
    return c.json({ examination: null, subjects: [], rows: [] });
  }

  const exam = await c.env.DB.prepare("SELECT id, name, academicYear FROM examinations WHERE id = ? LIMIT 1")
    .bind(examinationId)
    .first<{ id: string; name: string; academicYear: string }>();
  if (!exam) return c.json({ error: "Examination not found." }, 404);

  const [subjectsRes, studentsRes, marksRes] = await Promise.all([
    c.env.DB.prepare(
      `SELECT id, subjectName, maxMarks, passMarks
       FROM examination_subjects
       WHERE examinationId = ? AND className = ?
       ORDER BY subjectName ASC`
    )
      .bind(examinationId, className)
      .all<{ id: string; subjectName: string; maxMarks: number; passMarks: number }>(),
    c.env.DB.prepare(
      `SELECT s.id, s.admissionNo, s.firstName, s.lastName, s.guardianName, s.dateOfBirth,
              se.rollNo, se.className, se.section
       FROM student_enrollments se
       JOIN students s ON s.id = se.studentId
       WHERE se.academicYear = ? AND se.className = ? AND se.section = ? AND s.isActive = 1
       ORDER BY se.rollNo ASC, s.firstName ASC`
    )
      .bind(exam.academicYear, className, section)
      .all<{
        id: string;
        admissionNo: string;
        firstName: string;
        lastName: string;
        guardianName: string;
        dateOfBirth: string;
        rollNo: string | null;
        className: string;
        section: string;
      }>(),
    c.env.DB.prepare(
      `SELECT m.studentId, m.examinationSubjectId, m.marksObtained, m.grade
       FROM marks m
       JOIN examination_subjects es ON es.id = m.examinationSubjectId
       WHERE es.examinationId = ? AND es.className = ?`
    )
      .bind(examinationId, className)
      .all<{ studentId: string; examinationSubjectId: string; marksObtained: number; grade: string | null }>(),
  ]);

  const subjects = subjectsRes.results;
  const rows = studentsRes.results.map((stu) => {
    const subjectMarks = subjects.map((sub) => {
      const m = marksRes.results.find((mk) => mk.studentId === stu.id && mk.examinationSubjectId === sub.id);
      return {
        subjectId: sub.id,
        subjectName: sub.subjectName,
        maxMarks: sub.maxMarks,
        passMarks: sub.passMarks,
        marksObtained: m ? Number(m.marksObtained) : null,
        grade: m?.grade ?? null,
        passed: m ? Number(m.marksObtained) >= sub.passMarks : null,
      };
    });

    const entered = subjectMarks.filter((sm) => sm.marksObtained !== null);
    const totalObtained = entered.reduce((sum, sm) => sum + (sm.marksObtained ?? 0), 0);
    const totalMax = entered.reduce((sum, sm) => sum + sm.maxMarks, 0);
    const percentage = totalMax > 0 ? Math.round((totalObtained / totalMax) * 1000) / 10 : 0;
    const allPassed = entered.length === subjects.length && subjects.length > 0 && entered.every((sm) => sm.passed);

    return {
      student: stu,
      subjectMarks,
      totalObtained,
      totalMax,
      percentage,
      overallGrade: totalMax > 0 ? computeGrade(totalObtained, totalMax) : "—",
      resultStatus: entered.length === 0 ? "PENDING" : allPassed ? "PASS" : "FAIL",
    };
  });

  return c.json({ examination: exam, subjects, rows });
});

// ---- TIMETABLE & CALENDAR ----
adminAcademicsRoutes.get("/timetable", async (c) => {
  const year = c.req.query("year") || "2026-27";
  const [slots, divisions, staff] = await Promise.all([
    c.env.DB.prepare(
      `SELECT t.*, u.name as teacherName
       FROM timetables t
       LEFT JOIN staff_profiles sp ON sp.id = t.staffProfileId
       LEFT JOIN users u ON u.id = sp.userId
       WHERE t.academicYear = ?
       ORDER BY t.className ASC, t.section ASC, t.dayOfWeek ASC, t.periodNumber ASC`
    )
      .bind(year)
      .all(),
    c.env.DB.prepare("SELECT * FROM class_divisions ORDER BY className ASC, section ASC").all(),
    c.env.DB.prepare(
      `SELECT sp.id, u.name FROM staff_profiles sp JOIN users u ON u.id = sp.userId WHERE u.isActive = 1 ORDER BY u.name ASC`
    ).all(),
  ]);

  return c.json({ slots: slots.results, divisions: divisions.results, staff: staff.results });
});

adminAcademicsRoutes.post("/timetable", async (c) => {
  const body = await c.req.json().catch(() => null);
  const schema = z.object({
    className: z.string().min(1),
    section: z.string().min(1),
    academicYear: z.string().default("2026-27"),
    dayOfWeek: z.coerce.number().int().min(1).max(7),
    periodNumber: z.coerce.number().int().min(1),
    subjectName: z.string().min(1),
    staffProfileId: z.string().optional().nullable(),
    startTime: z.string().min(1),
    endTime: z.string().min(1),
  });
  const parsed = schema.safeParse(body);
  if (!parsed.success) return c.json({ error: parsed.error.issues[0]?.message ?? "Invalid slot" }, 400);

  const d = parsed.data;
  const conflict = await c.env.DB.prepare(
    `SELECT id FROM timetables
     WHERE academicYear = ? AND className = ? AND section = ? AND dayOfWeek = ? AND periodNumber = ?
     LIMIT 1`
  )
    .bind(d.academicYear, d.className, d.section, d.dayOfWeek, d.periodNumber)
    .first();
  if (conflict) {
    return c.json({ error: `Period ${d.periodNumber} on this day is already assigned.` }, 400);
  }

  const id = createId("tt");
  await c.env.DB.prepare(
    `INSERT INTO timetables (id, className, section, academicYear, dayOfWeek, periodNumber, subjectName, staffProfileId, startTime, endTime)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  )
    .bind(
      id,
      d.className,
      d.section,
      d.academicYear,
      d.dayOfWeek,
      d.periodNumber,
      d.subjectName,
      d.staffProfileId || null,
      d.startTime,
      d.endTime
    )
    .run();

  return c.json({ id }, 201);
});

adminAcademicsRoutes.delete("/timetable/:id", async (c) => {
  await c.env.DB.prepare("DELETE FROM timetables WHERE id = ?").bind(c.req.param("id")).run();
  return c.json({ ok: true });
});

adminAcademicsRoutes.put("/timetable/:id", async (c) => {
  const body = await c.req.json().catch(() => null);
  const { dayOfWeek, periodNumber, subjectName, startTime, endTime } = body || {};
  await c.env.DB.prepare(
    `UPDATE timetables
     SET dayOfWeek = COALESCE(?, dayOfWeek),
         periodNumber = COALESCE(?, periodNumber),
         subjectName = COALESCE(?, subjectName),
         startTime = COALESCE(?, startTime),
         endTime = COALESCE(?, endTime),
         updatedAt = datetime('now')
     WHERE id = ?`
  )
    .bind(
      dayOfWeek !== undefined ? Number(dayOfWeek) : null,
      periodNumber !== undefined ? Number(periodNumber) : null,
      subjectName ?? null,
      startTime ?? null,
      endTime ?? null,
      c.req.param("id")
    )
    .run();
  return c.json({ ok: true });
});

adminAcademicsRoutes.get("/calendar", async (c) => {
  const year = c.req.query("year") || currentAcademicYear();
  const { results } = await c.env.DB.prepare(
    "SELECT * FROM academic_calendar WHERE academicYear = ? ORDER BY startDate ASC"
  )
    .bind(year)
    .all();
  return c.json({ items: results.map((r) => ({ ...r, isHoliday: Boolean(r.isHoliday) })) });
});

adminAcademicsRoutes.post("/calendar", async (c) => {
  const body = await c.req.json().catch(() => null);
  const { title, description, startDate, endDate, isHoliday = false, academicYear } = body || {};
  if (!title || !startDate || !endDate) return c.json({ error: "Title and dates are required." }, 400);
  const year = typeof academicYear === "string" && /^\d{4}-\d{2}$/.test(academicYear) ? academicYear : currentAcademicYear();

  const id = createId("cal");
  await c.env.DB.prepare(
    "INSERT INTO academic_calendar (id, academicYear, title, description, startDate, endDate, isHoliday) VALUES (?, ?, ?, ?, ?, ?, ?)"
  )
    .bind(id, year, title, description || null, startDate, endDate, isHoliday ? 1 : 0)
    .run();
  return c.json({ id }, 201);
});

adminAcademicsRoutes.delete("/calendar/:id", async (c) => {
  await c.env.DB.prepare("DELETE FROM academic_calendar WHERE id = ?").bind(c.req.param("id")).run();
  return c.json({ ok: true });
});

// ---- CERTIFICATES ----
adminAcademicsRoutes.get("/certificates/templates", async (c) => {
  const { results } = await c.env.DB.prepare(
    "SELECT key, imageUrl FROM cms_content WHERE key LIKE 'certificate.template.%'"
  ).all();
  return c.json({ items: results });
});

adminAcademicsRoutes.post("/certificates/templates", async (c) => {
  const formData = await c.req.formData();
  const type = z.enum(["BONAFIDE", "TRANSFER", "CHARACTER"]).parse(formData.get("type"));
  const file = formData.get("file") as File | null;
  if (!file) return c.json({ error: "No file provided." }, 400);
  if (file.type !== "image/png" && file.type !== "image/jpeg") {
    return c.json({ error: "Template must be a PNG or JPG image." }, 400);
  }
  if (file.size > 8 * 1024 * 1024) return c.json({ error: "File too large (max 8MB)." }, 400);

  const ext = file.type === "image/png" ? "png" : "jpg";
  const key = `certificate-templates/${type}-${Date.now()}.${ext}`;
  await c.env.BUCKET.put(key, await file.arrayBuffer(), { httpMetadata: { contentType: file.type } });
  const url = `/api/files/${key}`;
  const cmsKey = `certificate.template.${type}`;
  const user = c.get("user");

  const existing = await c.env.DB.prepare("SELECT id, imageUrl FROM cms_content WHERE key = ? LIMIT 1")
    .bind(cmsKey)
    .first<{ id: string; imageUrl: string | null }>();

  if (existing) {
    await c.env.DB.prepare(
      "UPDATE cms_content SET imageUrl = ?, editedById = ?, updatedAt = datetime('now') WHERE key = ?"
    )
      .bind(url, user.id, cmsKey)
      .run();
    if (existing.imageUrl?.startsWith("/api/files/")) {
      await c.env.BUCKET.delete(existing.imageUrl.slice("/api/files/".length)).catch(() => {});
    }
  } else {
    await c.env.DB.prepare(
      `INSERT INTO cms_content (id, key, section, type, label, imageUrl, editedById)
       VALUES (?, ?, 'certificates', 'IMAGE', ?, ?, ?)`
    )
      .bind(createId("cms"), cmsKey, `${type} certificate template`, url, user.id)
      .run();
  }

  return c.json({ url });
});

adminAcademicsRoutes.delete("/certificates/templates/:type", async (c) => {
  const type = z.enum(["BONAFIDE", "TRANSFER", "CHARACTER"]).parse(c.req.param("type"));
  const cmsKey = `certificate.template.${type}`;
  const existing = await c.env.DB.prepare("SELECT imageUrl FROM cms_content WHERE key = ? LIMIT 1")
    .bind(cmsKey)
    .first<{ imageUrl: string | null }>();

  if (existing?.imageUrl?.startsWith("/api/files/")) {
    await c.env.BUCKET.delete(existing.imageUrl.slice("/api/files/".length)).catch(() => {});
  }
  await c.env.DB.prepare("UPDATE cms_content SET imageUrl = NULL, updatedAt = datetime('now') WHERE key = ?")
    .bind(cmsKey)
    .run();
  return c.json({ ok: true });
});

adminAcademicsRoutes.get("/certificates/context/:studentId", async (c) => {
  const studentId = c.req.param("studentId");
  const type = z.enum(["BONAFIDE", "TRANSFER", "CHARACTER"]).parse(c.req.query("type") || "BONAFIDE");
  const year = c.req.query("year") || currentAcademicYear();

  const [student, schoolName, schoolAddress, templateRow] = await Promise.all([
    c.env.DB.prepare(
      `SELECT s.*,
              COALESCE(se.className, s.className) as className,
              COALESCE(se.section, s.section) as section,
              COALESCE(se.rollNo, s.rollNo) as rollNo
       FROM students s
       LEFT JOIN student_enrollments se ON se.studentId = s.id AND se.academicYear = ?
       WHERE s.id = ? LIMIT 1`
    )
      .bind(year, studentId)
      .first(),
    c.env.DB.prepare("SELECT textValue FROM cms_content WHERE key = 'org.schoolName' LIMIT 1").first<{ textValue: string | null }>(),
    c.env.DB.prepare("SELECT textValue FROM cms_content WHERE key = 'org.address' LIMIT 1").first<{ textValue: string | null }>(),
    c.env.DB.prepare("SELECT imageUrl FROM cms_content WHERE key = ? LIMIT 1")
      .bind(`certificate.template.${type}`)
      .first<{ imageUrl: string | null }>(),
  ]);

  if (!student) return c.json({ error: "Student not found." }, 404);

  return c.json({
    student,
    schoolName: schoolName?.textValue ?? "",
    schoolAddress: schoolAddress?.textValue ?? "",
    templateUrl: templateRow?.imageUrl ?? null,
  });
});

adminAcademicsRoutes.post("/certificates/issue", async (c) => {
  const formData = await c.req.formData();
  const studentId = String(formData.get("studentId") || "");
  const type = z.enum(["BONAFIDE", "TRANSFER", "CHARACTER"]).parse(formData.get("type"));
  const certificateNo = String(formData.get("certificateNo") || "");
  const dataSnapshot = String(formData.get("dataSnapshot") || "{}");
  const academicYear = String(formData.get("academicYear") || currentAcademicYear());
  const file = formData.get("file") as File | null;

  if (!studentId || !certificateNo || !file) {
    return c.json({ error: "Missing certificate payload." }, 400);
  }

  const key = `certificates/${certificateNo}.pdf`;
  await c.env.BUCKET.put(key, await file.arrayBuffer(), {
    httpMetadata: { contentType: "application/pdf" },
  });
  const pdfUrl = `/api/files/${key}`;
  const user = c.get("user");
  const id = createId("cert");

  await c.env.DB.prepare(
    `INSERT INTO issued_certificates (id, studentId, academicYear, type, certificateNo, pdfUrl, dataSnapshot, issuedById)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  )
    .bind(id, studentId, academicYear, type, certificateNo, pdfUrl, dataSnapshot, user.id)
    .run();

  return c.json({ id, pdfUrl, certificateNo }, 201);
});

adminAcademicsRoutes.get("/certificates/history/:studentId", async (c) => {
  const { results } = await c.env.DB.prepare(
    "SELECT * FROM issued_certificates WHERE studentId = ? ORDER BY issuedDate DESC"
  )
    .bind(c.req.param("studentId"))
    .all();
  return c.json({ items: results });
});
