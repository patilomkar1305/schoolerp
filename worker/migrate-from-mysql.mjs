import fs from "fs";
import path from "path";
import { createRequire } from "module";

const require = createRequire(import.meta.url);
const { PrismaClient } = require("@prisma/client");

if (!process.env.DATABASE_URL) {
  console.error('Missing DATABASE_URL. Example:\n  $env:DATABASE_URL="mysql://root:PASSWORD@127.0.0.1:3306/school_erp"');
  process.exit(1);
}

const prisma = new PrismaClient();

function rewriteUrl(val) {
  if (typeof val !== "string") return val;
  if (val.startsWith("/uploads/")) return `/api/files${val}`;
  if (val.startsWith("/certificate-templates/")) return `/api/files${val}`;
  if (val.startsWith("/certificates/")) return `/api/files${val}`;
  return val;
}

function rewriteJsonUrls(val) {
  if (Array.isArray(val)) return val.map(rewriteJsonUrls);
  if (val && typeof val === "object") {
    const out = {};
    for (const [k, v] of Object.entries(val)) {
      out[k] = rewriteJsonUrls(v);
    }
    return out;
  }
  return rewriteUrl(val);
}

function sqlVal(v) {
  if (v === null || v === undefined) return "NULL";
  if (typeof v === "boolean") return v ? "1" : "0";
  if (typeof v === "number") return Number.isFinite(v) ? String(v) : "NULL";
  if (v instanceof Date) return `'${v.toISOString().replace(/'/g, "''")}'`;
  if (typeof v === "object") return `'${JSON.stringify(v).replace(/'/g, "''")}'`;
  return `'${String(v).replace(/'/g, "''")}'`;
}

function insertRows(table, columns, rows) {
  const lines = [];
  for (const row of rows) {
    const vals = columns.map((col) => sqlVal(row[col]));
    lines.push(`INSERT OR REPLACE INTO ${table} (${columns.map((c) => `"${c}"`).join(", ")}) VALUES (${vals.join(", ")});`);
  }
  return lines;
}

async function main() {
  const [
    users,
    staffProfiles,
    customFields,
    classDivisions,
    classTeachers,
    subjectTeachers,
    students,
    admissions,
    examinations,
    examSubjects,
    marks,
    timetables,
    calendar,
    notices,
    blogs,
    gallery,
    cms,
    contacts,
    certificates,
  ] = await Promise.all([
    prisma.user.findMany(),
    prisma.staffProfile.findMany(),
    prisma.staffCustomFieldDefinition.findMany(),
    prisma.classDivision.findMany(),
    prisma.classTeacher.findMany(),
    prisma.subjectTeacher.findMany(),
    prisma.student.findMany(),
    prisma.admissionEnquiry.findMany(),
    prisma.examination.findMany(),
    prisma.examinationSubject.findMany(),
    prisma.mark.findMany(),
    prisma.timetable.findMany(),
    prisma.academicCalendar.findMany(),
    prisma.notice.findMany(),
    prisma.blogPost.findMany(),
    prisma.galleryHighlight.findMany(),
    prisma.cmsContent.findMany(),
    prisma.contactMessage.findMany(),
    prisma.issuedCertificate.findMany(),
  ]);

  const sql = [
    "-- Auto-generated MySQL -> D1 export",
    "PRAGMA foreign_keys = OFF;",
    ...insertRows("users", ["id", "name", "email", "passwordHash", "role", "isActive", "image", "deletedAt", "createdAt", "updatedAt"], users.map((u) => ({ ...u, image: rewriteUrl(u.image) }))),
    ...insertRows("staff_profiles", ["id", "userId", "employeeCode", "designation", "department", "qualification", "phone", "address", "dateOfBirth", "dateOfJoining", "bankAccountNo", "bankIfsc", "photoUrl", "customFields", "createdAt", "updatedAt"], staffProfiles.map((s) => ({ ...s, photoUrl: rewriteUrl(s.photoUrl) }))),
    ...insertRows("staff_custom_field_definitions", ["id", "label", "order", "createdAt", "deletedAt"], customFields),
    ...insertRows("class_divisions", ["id", "className", "section", "createdAt"], classDivisions),
    ...insertRows("class_teachers", ["id", "academicYear", "className", "section", "staffProfileId", "createdAt", "updatedAt"], classTeachers),
    ...insertRows("subject_teachers", ["id", "academicYear", "className", "section", "subjectName", "staffProfileId", "createdAt"], subjectTeachers),
    ...insertRows("students", ["id", "admissionNo", "rollNo", "firstName", "lastName", "gender", "dateOfBirth", "className", "section", "guardianName", "guardianPhone", "guardianEmail", "address", "photoUrl", "isActive", "admissionDate", "createdAt", "updatedAt"], students.map((s) => ({ ...s, photoUrl: rewriteUrl(s.photoUrl) }))),
    ...insertRows("admission_enquiries", ["id", "studentName", "parentName", "phone", "email", "appliedClass", "message", "status", "internalNotes", "createdAt", "updatedAt"], admissions),
    ...insertRows("examinations", ["id", "name", "academicYear", "createdAt", "updatedAt"], examinations),
    ...insertRows("examination_subjects", ["id", "examinationId", "subjectName", "className", "maxMarks", "passMarks", "examDate", "customFields", "createdAt", "updatedAt"], examSubjects),
    ...insertRows("marks", ["id", "studentId", "examinationSubjectId", "marksObtained", "grade", "remarks", "enteredById", "createdAt", "updatedAt"], marks.map((m) => ({ ...m, marksObtained: Number(m.marksObtained) }))),
    ...insertRows("timetables", ["id", "className", "section", "academicYear", "dayOfWeek", "periodNumber", "subjectName", "staffProfileId", "startTime", "endTime", "createdAt", "updatedAt"], timetables),
    ...insertRows("academic_calendar", ["id", "title", "description", "startDate", "endDate", "isHoliday", "createdAt", "updatedAt"], calendar),
    ...insertRows("notices", ["id", "title", "content", "audience", "isPublished", "attachmentUrl", "postedById", "publishedAt", "createdAt", "updatedAt"], notices.map((n) => ({ ...n, attachmentUrl: rewriteUrl(n.attachmentUrl) }))),
    ...insertRows("blog_posts", ["id", "title", "slug", "excerpt", "content", "coverImage", "status", "authorId", "publishedAt", "createdAt", "updatedAt"], blogs.map((b) => ({ ...b, coverImage: rewriteUrl(b.coverImage) }))),
    ...insertRows("gallery_highlights", ["id", "title", "description", "imageUrl", "category", "width", "height", "displayOrder", "isPublished", "createdAt", "updatedAt"], gallery.map((g) => ({ ...g, imageUrl: rewriteUrl(g.imageUrl) }))),
    ...insertRows("cms_content", ["id", "key", "section", "type", "label", "textValue", "imageUrl", "jsonValue", "editedById", "createdAt", "updatedAt"], cms.map((c) => ({ ...c, imageUrl: rewriteUrl(c.imageUrl), jsonValue: rewriteJsonUrls(c.jsonValue) }))),
    ...insertRows("contact_messages", ["id", "name", "email", "phone", "subject", "message", "isRead", "createdAt"], contacts),
    ...insertRows("issued_certificates", ["id", "studentId", "type", "certificateNo", "issuedDate", "pdfUrl", "dataSnapshot", "issuedById", "createdAt"], certificates.map((c) => ({ ...c, pdfUrl: rewriteUrl(c.pdfUrl) }))),
    "PRAGMA foreign_keys = ON;",
  ];

  const outPath = path.join(process.cwd(), "worker", "data-export.sql");
  fs.writeFileSync(outPath, sql.join("\n"), "utf8");
  console.log("Exported to:", outPath);
  console.log({
    users: users.length,
    cms: cms.length,
    gallery: gallery.length,
    blogs: blogs.length,
    notices: notices.length,
    students: students.length,
    staff: staffProfiles.length,
    classes: classDivisions.length,
    examinations: examinations.length,
    marks: marks.length,
    certificates: certificates.length,
  });
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
