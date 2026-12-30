import { Hono } from "hono";
import { z } from "zod";
import type { Bindings, Variables } from "../types";
import { createId } from "../lib/utils";
import { currentAcademicYear } from "../lib/schema";

export const publicRoutes = new Hono<{ Bindings: Bindings; Variables: Variables }>();

function parseCmsRow(row: Record<string, unknown>) {
  let jsonValue: unknown = null;
  if (typeof row.jsonValue === "string" && row.jsonValue) {
    try {
      jsonValue = JSON.parse(row.jsonValue);
    } catch {
      jsonValue = null;
    }
  }
  return { ...row, jsonValue };
}

publicRoutes.get("/cms", async (c) => {
  const section = c.req.query("section");
  const sections = c.req.query("sections");

  if (sections) {
    const list = sections.split(",").map((s) => s.trim()).filter(Boolean);
    if (list.length === 0) return c.json({ items: [] });
    const placeholders = list.map(() => "?").join(",");
    const { results } = await c.env.DB.prepare(
      `SELECT * FROM cms_content WHERE section IN (${placeholders}) ORDER BY key ASC`
    )
      .bind(...list)
      .all();
    return c.json({ items: results.map(parseCmsRow) });
  }

  if (section) {
    const { results } = await c.env.DB.prepare(
      "SELECT * FROM cms_content WHERE section = ? ORDER BY key ASC"
    )
      .bind(section)
      .all();
    return c.json({ items: results.map(parseCmsRow) });
  }

  const { results } = await c.env.DB.prepare("SELECT * FROM cms_content ORDER BY key ASC").all();
  return c.json({ items: results.map(parseCmsRow) });
});

publicRoutes.get("/notices", async (c) => {
  const limit = Math.min(Number(c.req.query("limit") || 50), 100);
  const { results } = await c.env.DB.prepare(
    `SELECT n.*, u.name as postedByName
     FROM notices n
     LEFT JOIN users u ON u.id = n.postedById
     WHERE n.isPublished = 1 AND n.audience != 'STAFF'
     ORDER BY COALESCE(n.publishedAt, n.createdAt) DESC
     LIMIT ?`
  )
    .bind(limit)
    .all();
  return c.json({ items: results.map((r) => ({ ...r, isPublished: Boolean(r.isPublished) })) });
});

publicRoutes.get("/blogs", async (c) => {
  const { results } = await c.env.DB.prepare(
    `SELECT b.*, u.name as authorName
     FROM blog_posts b
     LEFT JOIN users u ON u.id = b.authorId
     WHERE b.status = 'PUBLISHED'
     ORDER BY COALESCE(b.publishedAt, b.createdAt) DESC`
  ).all();
  return c.json({ items: results });
});

publicRoutes.get("/blogs/:slug", async (c) => {
  const slug = c.req.param("slug");
  const post = await c.env.DB.prepare(
    `SELECT b.*, u.name as authorName
     FROM blog_posts b
     LEFT JOIN users u ON u.id = b.authorId
     WHERE b.slug = ? AND b.status = 'PUBLISHED'
     LIMIT 1`
  )
    .bind(slug)
    .first();

  if (!post) return c.json({ error: "Not found" }, 404);
  return c.json({ item: post });
});

publicRoutes.get("/gallery", async (c) => {
  const category = c.req.query("category");
  const sql = category
    ? "SELECT * FROM gallery_highlights WHERE isPublished = 1 AND category = ? ORDER BY displayOrder ASC, createdAt DESC"
    : "SELECT * FROM gallery_highlights WHERE isPublished = 1 ORDER BY displayOrder ASC, createdAt DESC";
  const stmt = category ? c.env.DB.prepare(sql).bind(category) : c.env.DB.prepare(sql);
  const { results } = await stmt.all();
  return c.json({ items: results.map((r) => ({ ...r, isPublished: Boolean(r.isPublished) })) });
});

publicRoutes.get("/calendar", async (c) => {
  const year = c.req.query("year") || currentAcademicYear();
  const { results } = await c.env.DB.prepare(
    "SELECT * FROM academic_calendar WHERE academicYear = ? ORDER BY startDate ASC"
  )
    .bind(year)
    .all();
  return c.json({ items: results.map((r) => ({ ...r, isHoliday: Boolean(r.isHoliday) })) });
});

publicRoutes.get("/exam-schedule", async (c) => {
  const year = c.req.query("year") || currentAcademicYear();
  const { results } = await c.env.DB.prepare(
    `SELECT es.className, es.subjectName, es.examDate, es.maxMarks, e.name as examinationName, e.academicYear
     FROM examination_subjects es
     JOIN examinations e ON e.id = es.examinationId
     WHERE e.academicYear = ?
     ORDER BY es.className ASC, e.createdAt DESC, es.examDate ASC`
  )
    .bind(year)
    .all();
  return c.json({ items: results });
});

publicRoutes.get("/classes", async (c) => {
  const { results } = await c.env.DB.prepare(
    "SELECT * FROM class_divisions ORDER BY className ASC, section ASC"
  ).all();
  return c.json({ items: results });
});

publicRoutes.get("/timetable", async (c) => {
  const year = c.req.query("year") || "2026-27";
  const className = c.req.query("className") || "";
  const section = c.req.query("section") || "";
  if (!className || !section) return c.json({ items: [] });

  const { results } = await c.env.DB.prepare(
    `SELECT t.*, u.name as teacherName
     FROM timetables t
     LEFT JOIN staff_profiles sp ON sp.id = t.staffProfileId
     LEFT JOIN users u ON u.id = sp.userId
     WHERE t.academicYear = ? AND t.className = ? AND t.section = ?
     ORDER BY t.dayOfWeek ASC, t.periodNumber ASC`
  )
    .bind(year, className, section)
    .all();

  return c.json({ items: results });
});

const enquirySchema = z.object({
  studentName: z.string().min(2),
  parentName: z.string().min(2),
  phone: z.string().min(6),
  email: z.string().email().optional().or(z.literal("")),
  appliedClass: z.string().min(1),
  message: z.string().optional(),
});

publicRoutes.post("/admissions", async (c) => {
  const body = await c.req.json().catch(() => null);
  const parsed = enquirySchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: parsed.error.issues[0]?.message ?? "Invalid enquiry" }, 400);
  }
  const id = createId("enq");
  const d = parsed.data;
  const year = currentAcademicYear();
  await c.env.DB.prepare(
    `INSERT INTO admission_enquiries (id, academicYear, studentName, parentName, phone, email, appliedClass, message)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  )
    .bind(id, year, d.studentName, d.parentName, d.phone, d.email || null, d.appliedClass, d.message || null)
    .run();
  return c.json({ id }, 201);
});

const contactSchema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  phone: z.string().optional(),
  subject: z.string().optional(),
  message: z.string().min(5),
});

publicRoutes.post("/contact", async (c) => {
  const body = await c.req.json().catch(() => null);
  const parsed = contactSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: parsed.error.issues[0]?.message ?? "Invalid message" }, 400);
  }
  const id = createId("msg");
  const d = parsed.data;
  await c.env.DB.prepare(
    `INSERT INTO contact_messages (id, name, email, phone, subject, message)
     VALUES (?, ?, ?, ?, ?, ?)`
  )
    .bind(id, d.name, d.email, d.phone || null, d.subject || null, d.message)
    .run();
  return c.json({ id }, 201);
});
