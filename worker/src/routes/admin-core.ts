import { Hono } from "hono";
import { z } from "zod";
import type { Bindings, Variables } from "../types";
import { authMiddleware } from "../lib/auth";
import { currentAcademicYear } from "../lib/schema";
import { createId, slugify } from "../lib/utils";

export const adminCoreRoutes = new Hono<{ Bindings: Bindings; Variables: Variables }>();
adminCoreRoutes.use("*", authMiddleware);

adminCoreRoutes.get("/dashboard", async (c) => {
  const year = c.req.query("year") || currentAcademicYear();
  const [students, enquiries, notices, staff, unreadMessages, recentNotices, recentEnquiries] = await Promise.all([
    c.env.DB.prepare(
      `SELECT COUNT(*) as count
       FROM student_enrollments se
       JOIN students s ON s.id = se.studentId
       WHERE se.academicYear = ? AND se.status = 'ACTIVE' AND s.isActive = 1`
    )
      .bind(year)
      .first<{ count: number }>(),
    c.env.DB.prepare(
      "SELECT COUNT(*) as count FROM admission_enquiries WHERE status = 'PENDING' AND academicYear = ?"
    )
      .bind(year)
      .first<{ count: number }>(),
    c.env.DB.prepare(
      "SELECT COUNT(*) as count FROM notices WHERE isPublished = 1 AND academicYear = ?"
    )
      .bind(year)
      .first<{ count: number }>(),
    c.env.DB.prepare(
      `SELECT COUNT(*) as count
       FROM staff_profiles sp
       JOIN users u ON u.id = sp.userId
       WHERE u.isActive = 1 AND u.deletedAt IS NULL`
    ).first<{ count: number }>(),
    c.env.DB.prepare("SELECT COUNT(*) as count FROM contact_messages WHERE isRead = 0").first<{ count: number }>(),
    c.env.DB.prepare(
      "SELECT id, title, isPublished, createdAt FROM notices WHERE academicYear = ? ORDER BY createdAt DESC LIMIT 5"
    )
      .bind(year)
      .all(),
    c.env.DB.prepare(
      "SELECT id, studentName, appliedClass, createdAt FROM admission_enquiries WHERE status = 'PENDING' AND academicYear = ? ORDER BY createdAt DESC LIMIT 5"
    )
      .bind(year)
      .all(),
  ]);

  return c.json({
    academicYear: year,
    stats: {
      studentCount: students?.count ?? 0,
      pendingEnquiries: enquiries?.count ?? 0,
      publishedNotices: notices?.count ?? 0,
      staffCount: staff?.count ?? 0,
      unreadMessages: unreadMessages?.count ?? 0,
    },
    recentNotices: recentNotices.results.map((n) => ({ ...n, isPublished: Boolean(n.isPublished) })),
    recentEnquiries: recentEnquiries.results,
  });
});

// ---- CMS ----
const cmsUpsertSchema = z.object({
  key: z.string().min(1),
  section: z.string().min(1),
  type: z.enum(["TEXT", "RICH_TEXT", "IMAGE", "BANNER", "JSON"]),
  label: z.string().min(1),
  textValue: z.string().optional().nullable(),
  imageUrl: z.string().optional().nullable(),
  jsonValue: z.any().optional(),
});

adminCoreRoutes.put("/cms", async (c) => {
  const body = await c.req.json().catch(() => null);
  const parsed = cmsUpsertSchema.safeParse(body);
  if (!parsed.success) return c.json({ error: parsed.error.issues[0]?.message ?? "Invalid input" }, 400);

  const d = parsed.data;
  const user = c.get("user");
  const jsonStr = d.jsonValue !== undefined ? JSON.stringify(d.jsonValue) : null;

  const existing = await c.env.DB.prepare("SELECT id FROM cms_content WHERE key = ? LIMIT 1")
    .bind(d.key)
    .first<{ id: string }>();

  if (existing) {
    await c.env.DB.prepare(
      `UPDATE cms_content
       SET label = ?,
           textValue = COALESCE(?, textValue),
           imageUrl = COALESCE(?, imageUrl),
           jsonValue = COALESCE(?, jsonValue),
           editedById = ?,
           updatedAt = datetime('now')
       WHERE key = ?`
    )
      .bind(d.label, d.textValue ?? null, d.imageUrl ?? null, jsonStr, user.id, d.key)
      .run();
  } else {
    await c.env.DB.prepare(
      `INSERT INTO cms_content (id, key, section, type, label, textValue, imageUrl, jsonValue, editedById)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
      .bind(
        createId("cms"),
        d.key,
        d.section,
        d.type,
        d.label,
        d.textValue ?? null,
        d.imageUrl ?? null,
        jsonStr,
        user.id
      )
      .run();
  }

  return c.json({ ok: true });
});

adminCoreRoutes.get("/cms/gallery", async (c) => {
  const { results } = await c.env.DB.prepare(
    "SELECT * FROM gallery_highlights ORDER BY displayOrder ASC, createdAt DESC"
  ).all();
  return c.json({ items: results.map((r) => ({ ...r, isPublished: Boolean(r.isPublished) })) });
});

const gallerySchema = z.object({
  title: z.string().min(1),
  description: z.string().optional(),
  imageUrl: z.string().min(1),
  category: z.string().min(1),
  displayOrder: z.number().int().optional(),
});

adminCoreRoutes.post("/cms/gallery", async (c) => {
  const body = await c.req.json().catch(() => null);
  const parsed = gallerySchema.safeParse(body);
  if (!parsed.success) return c.json({ error: parsed.error.issues[0]?.message ?? "Invalid input" }, 400);

  const id = createId("gal");
  const d = parsed.data;
  await c.env.DB.prepare(
    `INSERT INTO gallery_highlights (id, title, description, imageUrl, category, displayOrder, isPublished)
     VALUES (?, ?, ?, ?, ?, ?, 1)`
  )
    .bind(id, d.title, d.description ?? null, d.imageUrl, d.category, d.displayOrder ?? 0)
    .run();

  return c.json({ id }, 201);
});

adminCoreRoutes.delete("/cms/gallery/:id", async (c) => {
  await c.env.DB.prepare("DELETE FROM gallery_highlights WHERE id = ?").bind(c.req.param("id")).run();
  return c.json({ ok: true });
});

// ---- BLOGS ----
adminCoreRoutes.get("/blogs", async (c) => {
  const { results } = await c.env.DB.prepare(
    "SELECT * FROM blog_posts ORDER BY createdAt DESC"
  ).all();
  return c.json({ items: results });
});

const blogSchema = z.object({
  title: z.string().min(1),
  excerpt: z.string().optional(),
  content: z.string().min(1),
  coverImage: z.string().optional().nullable(),
  status: z.enum(["DRAFT", "PUBLISHED", "ARCHIVED"]).default("DRAFT"),
});

adminCoreRoutes.post("/blogs", async (c) => {
  const body = await c.req.json().catch(() => null);
  const parsed = blogSchema.safeParse(body);
  if (!parsed.success) return c.json({ error: parsed.error.issues[0]?.message ?? "Invalid input" }, 400);

  const d = parsed.data;
  const user = c.get("user");
  const baseSlug = slugify(d.title);
  let slug = baseSlug;
  let counter = 1;
  while (await c.env.DB.prepare("SELECT id FROM blog_posts WHERE slug = ? LIMIT 1").bind(slug).first()) {
    slug = `${baseSlug}-${counter++}`;
  }

  const id = createId("blog");
  const publishedAt = d.status === "PUBLISHED" ? new Date().toISOString() : null;
  await c.env.DB.prepare(
    `INSERT INTO blog_posts (id, title, slug, excerpt, content, coverImage, status, authorId, publishedAt)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
  )
    .bind(id, d.title, slug, d.excerpt ?? null, d.content, d.coverImage ?? null, d.status, user.id, publishedAt)
    .run();

  return c.json({ id, slug }, 201);
});

adminCoreRoutes.put("/blogs/:id", async (c) => {
  const id = c.req.param("id");
  const body = await c.req.json().catch(() => null);
  const parsed = blogSchema.partial().safeParse(body);
  if (!parsed.success) return c.json({ error: parsed.error.issues[0]?.message ?? "Invalid input" }, 400);

  const existing = await c.env.DB.prepare("SELECT * FROM blog_posts WHERE id = ? LIMIT 1")
    .bind(id)
    .first<{ status: string; publishedAt: string | null }>();
  if (!existing) return c.json({ error: "Blog post not found." }, 404);

  const d = parsed.data;
  const publishedAt =
    d.status === "PUBLISHED" && !existing.publishedAt ? new Date().toISOString() : existing.publishedAt;

  await c.env.DB.prepare(
    `UPDATE blog_posts
     SET title = COALESCE(?, title),
         excerpt = COALESCE(?, excerpt),
         content = COALESCE(?, content),
         coverImage = COALESCE(?, coverImage),
         status = COALESCE(?, status),
         publishedAt = ?,
         updatedAt = datetime('now')
     WHERE id = ?`
  )
    .bind(
      d.title ?? null,
      d.excerpt ?? null,
      d.content ?? null,
      d.coverImage ?? null,
      d.status ?? null,
      publishedAt,
      id
    )
    .run();

  return c.json({ ok: true });
});

adminCoreRoutes.delete("/blogs/:id", async (c) => {
  await c.env.DB.prepare("DELETE FROM blog_posts WHERE id = ?").bind(c.req.param("id")).run();
  return c.json({ ok: true });
});

// ---- STUDENTS ----
adminCoreRoutes.get("/students", async (c) => {
  const year = c.req.query("year") || currentAcademicYear();
  const className = c.req.query("className");
  const section = c.req.query("section");
  const search = c.req.query("search")?.trim();
  const includeInactive = c.req.query("includeInactive") === "true";

  const conditions = ["se.academicYear = ?"];
  const params: unknown[] = [year];
  if (!includeInactive) {
    conditions.push("s.isActive = 1");
  }
  if (className) {
    conditions.push("se.className = ?");
    params.push(className);
  }
  if (section) {
    conditions.push("se.section = ?");
    params.push(section);
  }
  if (search) {
    conditions.push("(s.firstName LIKE ? OR s.lastName LIKE ? OR s.admissionNo LIKE ?)");
    const like = `%${search}%`;
    params.push(like, like, like);
  }

  const sql = `
    SELECT s.*, se.className as className, se.section as section, se.rollNo as rollNo,
           se.academicYear as academicYear, se.status as enrollmentStatus
    FROM student_enrollments se
    JOIN students s ON s.id = se.studentId
    WHERE ${conditions.join(" AND ")}
    ORDER BY se.className ASC, se.section ASC, se.rollNo ASC, s.firstName ASC
  `;
  const { results } = await c.env.DB.prepare(sql).bind(...params).all();
  return c.json({ items: results.map((r) => ({ ...r, isActive: Boolean(r.isActive) })) });
});

adminCoreRoutes.get("/students/search", async (c) => {
  const q = (c.req.query("q") || "").trim();
  const year = c.req.query("year") || currentAcademicYear();
  if (q.length < 2) return c.json({ items: [] });
  const like = `%${q}%`;
  const { results } = await c.env.DB.prepare(
    `SELECT s.id, s.firstName, s.lastName, s.admissionNo,
            COALESCE(se.className, s.className) as className,
            COALESCE(se.section, s.section) as section
     FROM students s
     LEFT JOIN student_enrollments se ON se.studentId = s.id AND se.academicYear = ?
     WHERE s.isActive = 1 AND (s.firstName LIKE ? OR s.lastName LIKE ? OR s.admissionNo LIKE ?)
     LIMIT 15`
  )
    .bind(year, like, like, like)
    .all();
  return c.json({ items: results });
});

const studentSchema = z.object({
  academicYear: z.string().regex(/^\d{4}-\d{2}$/).optional(),
  admissionNo: z.string().min(1),
  rollNo: z.string().optional().nullable(),
  firstName: z.string().min(1),
  lastName: z.string().min(1),
  gender: z.enum(["MALE", "FEMALE", "OTHER"]),
  dateOfBirth: z.string().min(1),
  className: z.string().min(1),
  section: z.string().min(1),
  guardianName: z.string().min(1),
  guardianPhone: z.string().min(6),
  guardianEmail: z.string().email().optional().or(z.literal("")),
  address: z.string().optional().nullable(),
});

adminCoreRoutes.post("/students", async (c) => {
  const body = await c.req.json().catch(() => null);
  const parsed = studentSchema.safeParse(body);
  if (!parsed.success) return c.json({ error: parsed.error.issues[0]?.message ?? "Invalid input" }, 400);

  const d = parsed.data;
  const year = d.academicYear || currentAcademicYear();
  const division = await c.env.DB.prepare(
    "SELECT id FROM class_divisions WHERE className = ? AND section = ? LIMIT 1"
  )
    .bind(d.className, d.section)
    .first();
  if (!division) {
    return c.json({ error: `Class ${d.className} - ${d.section} does not exist. Create it under Classes first.` }, 400);
  }

  const existingAdm = await c.env.DB.prepare("SELECT id FROM students WHERE admissionNo = ? LIMIT 1")
    .bind(d.admissionNo.trim())
    .first();
  if (existingAdm) {
    return c.json({ error: `Admission number "${d.admissionNo}" already exists.` }, 400);
  }

  const id = createId("stu");
  const enrollmentId = createId("enr");
  await c.env.DB.batch([
    c.env.DB.prepare(
      `INSERT INTO students (id, admissionNo, rollNo, firstName, lastName, gender, dateOfBirth, className, section, guardianName, guardianPhone, guardianEmail, address)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).bind(
      id,
      d.admissionNo.trim(),
      d.rollNo || null,
      d.firstName.trim(),
      d.lastName.trim(),
      d.gender,
      d.dateOfBirth,
      d.className,
      d.section,
      d.guardianName.trim(),
      d.guardianPhone.trim(),
      d.guardianEmail || null,
      d.address || null
    ),
    c.env.DB.prepare(
      `INSERT INTO student_enrollments (id, studentId, academicYear, className, section, rollNo, status)
       VALUES (?, ?, ?, ?, ?, ?, 'ACTIVE')`
    ).bind(enrollmentId, id, year, d.className, d.section, d.rollNo || null),
  ]);

  return c.json({ id }, 201);
});

adminCoreRoutes.put("/students/:id", async (c) => {
  const id = c.req.param("id");
  const body = await c.req.json().catch(() => null);
  const parsed = studentSchema.partial().safeParse(body);
  if (!parsed.success) return c.json({ error: parsed.error.issues[0]?.message ?? "Invalid input" }, 400);

  const d = parsed.data;
  const year = d.academicYear || currentAcademicYear();
  if (d.className && d.section) {
    const division = await c.env.DB.prepare(
      "SELECT id FROM class_divisions WHERE className = ? AND section = ? LIMIT 1"
    )
      .bind(d.className, d.section)
      .first();
    if (!division) {
      return c.json({ error: `Class ${d.className} - ${d.section} does not exist.` }, 400);
    }
  }

  const stmts: D1PreparedStatement[] = [
    c.env.DB.prepare(
      `UPDATE students
       SET admissionNo = COALESCE(?, admissionNo),
           rollNo = COALESCE(?, rollNo),
           firstName = COALESCE(?, firstName),
           lastName = COALESCE(?, lastName),
           gender = COALESCE(?, gender),
           dateOfBirth = COALESCE(?, dateOfBirth),
           className = COALESCE(?, className),
           section = COALESCE(?, section),
           guardianName = COALESCE(?, guardianName),
           guardianPhone = COALESCE(?, guardianPhone),
           guardianEmail = COALESCE(?, guardianEmail),
           address = COALESCE(?, address),
           updatedAt = datetime('now')
       WHERE id = ?`
    ).bind(
      d.admissionNo ?? null,
      d.rollNo ?? null,
      d.firstName ?? null,
      d.lastName ?? null,
      d.gender ?? null,
      d.dateOfBirth ?? null,
      d.className ?? null,
      d.section ?? null,
      d.guardianName ?? null,
      d.guardianPhone ?? null,
      d.guardianEmail ?? null,
      d.address ?? null,
      id
    ),
  ];

  if (d.className && d.section) {
    stmts.push(
      c.env.DB.prepare(
        `INSERT INTO student_enrollments (id, studentId, academicYear, className, section, rollNo, status)
         VALUES (?, ?, ?, ?, ?, ?, 'ACTIVE')
         ON CONFLICT(studentId, academicYear) DO UPDATE
         SET className = excluded.className,
             section = excluded.section,
             rollNo = COALESCE(excluded.rollNo, student_enrollments.rollNo),
             updatedAt = datetime('now')`
      ).bind(createId("enr"), id, year, d.className, d.section, d.rollNo ?? null)
    );
  }

  await c.env.DB.batch(stmts);
  return c.json({ ok: true });
});

adminCoreRoutes.get("/students/:id/history", async (c) => {
  const { results } = await c.env.DB.prepare(
    `SELECT academicYear, className, section, rollNo, status, updatedAt
     FROM student_enrollments
     WHERE studentId = ?
     ORDER BY academicYear DESC`
  )
    .bind(c.req.param("id"))
    .all();
  return c.json({ items: results });
});

adminCoreRoutes.patch("/students/:id/deactivate", async (c) => {
  await c.env.DB.prepare("UPDATE students SET isActive = 0, updatedAt = datetime('now') WHERE id = ?")
    .bind(c.req.param("id"))
    .run();
  return c.json({ ok: true });
});

adminCoreRoutes.patch("/students/:id/reactivate", async (c) => {
  await c.env.DB.prepare("UPDATE students SET isActive = 1, updatedAt = datetime('now') WHERE id = ?")
    .bind(c.req.param("id"))
    .run();
  return c.json({ ok: true });
});

adminCoreRoutes.post("/students/migrate", async (c) => {
  const body = await c.req.json().catch(() => null);
  const schema = z.object({
    studentIds: z.array(z.string().min(1)).min(1, "Select at least one student."),
    fromYear: z.string().regex(/^\d{4}-\d{2}$/).optional(),
    toYear: z.string().regex(/^\d{4}-\d{2}$/).optional(),
    toClassName: z.string().min(1),
    toSection: z.string().min(1),
  });
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: parsed.error.issues[0]?.message ?? "Select students and target class/section." }, 400);
  }

  const { studentIds, toClassName, toSection } = parsed.data;
  const fromYear = parsed.data.fromYear || currentAcademicYear();
  const toYear = parsed.data.toYear || fromYear;

  const division = await c.env.DB.prepare(
    "SELECT id FROM class_divisions WHERE className = ? AND section = ? LIMIT 1"
  )
    .bind(toClassName, toSection)
    .first();
  if (!division) {
    return c.json({ error: `Class ${toClassName} - ${toSection} does not exist.` }, 400);
  }

  const stmts: D1PreparedStatement[] = [];
  for (const studentId of studentIds) {
    if (toYear !== fromYear) {
      stmts.push(
        c.env.DB.prepare(
          `UPDATE student_enrollments
           SET status = 'PROMOTED', updatedAt = datetime('now')
           WHERE studentId = ? AND academicYear = ?`
        ).bind(studentId, fromYear)
      );
    }
    stmts.push(
      c.env.DB.prepare(
        `INSERT INTO student_enrollments (id, studentId, academicYear, className, section, status)
         VALUES (?, ?, ?, ?, ?, 'ACTIVE')
         ON CONFLICT(studentId, academicYear) DO UPDATE
         SET className = excluded.className,
             section = excluded.section,
             status = 'ACTIVE',
             updatedAt = datetime('now')`
      ).bind(createId("enr"), studentId, toYear, toClassName, toSection)
    );
    if (toYear >= fromYear) {
      stmts.push(
        c.env.DB.prepare(
          `UPDATE students SET className = ?, section = ?, updatedAt = datetime('now') WHERE id = ?`
        ).bind(toClassName, toSection, studentId)
      );
    }
  }

  await c.env.DB.batch(stmts);
  return c.json({ ok: true, migratedCount: studentIds.length, toYear });
});

// ---- ADMISSIONS ----
adminCoreRoutes.get("/admissions", async (c) => {
  const year = c.req.query("year");
  const sql = year
    ? "SELECT * FROM admission_enquiries WHERE academicYear = ? ORDER BY createdAt DESC"
    : "SELECT * FROM admission_enquiries ORDER BY createdAt DESC";
  const stmt = year ? c.env.DB.prepare(sql).bind(year) : c.env.DB.prepare(sql);
  const { results } = await stmt.all();
  return c.json({ items: results });
});

adminCoreRoutes.patch("/admissions/:id", async (c) => {
  const body = await c.req.json().catch(() => null);
  const parsed = z
    .object({
      status: z.enum(["PENDING", "CONTACTED", "ADMITTED", "REJECTED"]),
      internalNotes: z.string().optional().nullable(),
    })
    .safeParse(body);
  if (!parsed.success) {
    return c.json({ error: parsed.error.issues[0]?.message ?? "Invalid admission status." }, 400);
  }

  await c.env.DB.prepare(
    "UPDATE admission_enquiries SET status = ?, internalNotes = COALESCE(?, internalNotes), updatedAt = datetime('now') WHERE id = ?"
  )
    .bind(parsed.data.status, parsed.data.internalNotes ?? null, c.req.param("id"))
    .run();
  return c.json({ ok: true });
});

// ---- CONTACT MESSAGES ----
adminCoreRoutes.get("/messages", async (c) => {
  const { results } = await c.env.DB.prepare(
    "SELECT * FROM contact_messages ORDER BY createdAt DESC"
  ).all();
  return c.json({ items: results.map((r) => ({ ...r, isRead: Boolean(r.isRead) })) });
});

adminCoreRoutes.patch("/messages/:id/read", async (c) => {
  const body = await c.req.json().catch(() => null);
  const isRead = body?.isRead !== false ? 1 : 0;
  await c.env.DB.prepare("UPDATE contact_messages SET isRead = ? WHERE id = ?")
    .bind(isRead, c.req.param("id"))
    .run();
  return c.json({ ok: true });
});

adminCoreRoutes.delete("/messages/:id", async (c) => {
  await c.env.DB.prepare("DELETE FROM contact_messages WHERE id = ?").bind(c.req.param("id")).run();
  return c.json({ ok: true });
});

// ---- NOTICES ----
adminCoreRoutes.get("/notices", async (c) => {
  const year = c.req.query("year");
  const sql = year
    ? "SELECT * FROM notices WHERE academicYear = ? ORDER BY createdAt DESC"
    : "SELECT * FROM notices ORDER BY createdAt DESC";
  const stmt = year ? c.env.DB.prepare(sql).bind(year) : c.env.DB.prepare(sql);
  const { results } = await stmt.all();
  return c.json({ items: results.map((r) => ({ ...r, isPublished: Boolean(r.isPublished) })) });
});

const noticeSchema = z.object({
  academicYear: z.string().regex(/^\d{4}-\d{2}$/).optional(),
  title: z.string().min(1),
  content: z.string().min(1),
  audience: z.enum(["ALL", "STUDENTS", "PARENTS", "STAFF"]).default("ALL"),
  isPublished: z.boolean().default(false),
  attachmentUrl: z.string().optional().nullable(),
});

adminCoreRoutes.post("/notices", async (c) => {
  const body = await c.req.json().catch(() => null);
  const parsed = noticeSchema.safeParse(body);
  if (!parsed.success) return c.json({ error: parsed.error.issues[0]?.message ?? "Invalid input" }, 400);

  const d = parsed.data;
  const year = d.academicYear || currentAcademicYear();
  const user = c.get("user");
  const id = createId("not");
  const publishedAt = d.isPublished ? new Date().toISOString() : null;

  await c.env.DB.prepare(
    `INSERT INTO notices (id, academicYear, title, content, audience, isPublished, attachmentUrl, postedById, publishedAt)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
  )
    .bind(id, year, d.title, d.content, d.audience, d.isPublished ? 1 : 0, d.attachmentUrl ?? null, user.id, publishedAt)
    .run();

  return c.json({ id }, 201);
});

adminCoreRoutes.patch("/notices/:id/publish", async (c) => {
  const body = await c.req.json().catch(() => null);
  const isPublished = Boolean(body?.isPublished);
  const publishedAt = isPublished ? new Date().toISOString() : null;
  await c.env.DB.prepare(
    "UPDATE notices SET isPublished = ?, publishedAt = ?, updatedAt = datetime('now') WHERE id = ?"
  )
    .bind(isPublished ? 1 : 0, publishedAt, c.req.param("id"))
    .run();
  return c.json({ ok: true });
});

adminCoreRoutes.delete("/notices/:id", async (c) => {
  await c.env.DB.prepare("DELETE FROM notices WHERE id = ?").bind(c.req.param("id")).run();
  return c.json({ ok: true });
});
