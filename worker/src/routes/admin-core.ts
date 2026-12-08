import { Hono } from "hono";
import { z } from "zod";
import type { Bindings, Variables } from "../types";
import { authMiddleware } from "../lib/auth";
import { createId, slugify } from "../lib/utils";

export const adminCoreRoutes = new Hono<{ Bindings: Bindings; Variables: Variables }>();
adminCoreRoutes.use("*", authMiddleware);

adminCoreRoutes.get("/dashboard", async (c) => {
  const [students, enquiries, notices, staff, recentNotices, recentEnquiries] = await Promise.all([
    c.env.DB.prepare("SELECT COUNT(*) as count FROM students WHERE isActive = 1").first<{ count: number }>(),
    c.env.DB.prepare("SELECT COUNT(*) as count FROM admission_enquiries WHERE status = 'PENDING'").first<{ count: number }>(),
    c.env.DB.prepare("SELECT COUNT(*) as count FROM notices WHERE isPublished = 1").first<{ count: number }>(),
    c.env.DB.prepare("SELECT COUNT(*) as count FROM staff_profiles").first<{ count: number }>(),
    c.env.DB.prepare("SELECT id, title, isPublished, createdAt FROM notices ORDER BY createdAt DESC LIMIT 5").all(),
    c.env.DB.prepare(
      "SELECT id, studentName, appliedClass, createdAt FROM admission_enquiries WHERE status = 'PENDING' ORDER BY createdAt DESC LIMIT 5"
    ).all(),
  ]);

  return c.json({
    stats: {
      studentCount: students?.count ?? 0,
      pendingEnquiries: enquiries?.count ?? 0,
      publishedNotices: notices?.count ?? 0,
      staffCount: staff?.count ?? 0,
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
  const className = c.req.query("className");
  const section = c.req.query("section");
  const search = c.req.query("search")?.trim();

  const conditions = ["isActive = 1"];
  const params: unknown[] = [];
  if (className) {
    conditions.push("className = ?");
    params.push(className);
  }
  if (section) {
    conditions.push("section = ?");
    params.push(section);
  }
  if (search) {
    conditions.push("(firstName LIKE ? OR lastName LIKE ? OR admissionNo LIKE ?)");
    const like = `%${search}%`;
    params.push(like, like, like);
  }

  const sql = `SELECT * FROM students WHERE ${conditions.join(" AND ")} ORDER BY className ASC, section ASC, rollNo ASC`;
  const { results } = await c.env.DB.prepare(sql).bind(...params).all();
  return c.json({ items: results.map((r) => ({ ...r, isActive: Boolean(r.isActive) })) });
});

adminCoreRoutes.get("/students/search", async (c) => {
  const q = (c.req.query("q") || "").trim();
  if (q.length < 2) return c.json({ items: [] });
  const like = `%${q}%`;
  const { results } = await c.env.DB.prepare(
    `SELECT id, firstName, lastName, admissionNo, className, section
     FROM students
     WHERE isActive = 1 AND (firstName LIKE ? OR lastName LIKE ? OR admissionNo LIKE ?)
     LIMIT 15`
  )
    .bind(like, like, like)
    .all();
  return c.json({ items: results });
});

const studentSchema = z.object({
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
  const division = await c.env.DB.prepare(
    "SELECT id FROM class_divisions WHERE className = ? AND section = ? LIMIT 1"
  )
    .bind(d.className, d.section)
    .first();
  if (!division) {
    return c.json({ error: `Class ${d.className} - ${d.section} does not exist. Create it under Classes first.` }, 400);
  }

  const id = createId("stu");
  await c.env.DB.prepare(
    `INSERT INTO students (id, admissionNo, rollNo, firstName, lastName, gender, dateOfBirth, className, section, guardianName, guardianPhone, guardianEmail, address)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  )
    .bind(
      id,
      d.admissionNo,
      d.rollNo || null,
      d.firstName,
      d.lastName,
      d.gender,
      d.dateOfBirth,
      d.className,
      d.section,
      d.guardianName,
      d.guardianPhone,
      d.guardianEmail || null,
      d.address || null
    )
    .run();

  return c.json({ id }, 201);
});

adminCoreRoutes.put("/students/:id", async (c) => {
  const id = c.req.param("id");
  const body = await c.req.json().catch(() => null);
  const parsed = studentSchema.partial().safeParse(body);
  if (!parsed.success) return c.json({ error: parsed.error.issues[0]?.message ?? "Invalid input" }, 400);

  const d = parsed.data;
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

  await c.env.DB.prepare(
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
  )
    .bind(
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
    )
    .run();

  return c.json({ ok: true });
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
  const studentIds = Array.isArray(body?.studentIds) ? (body.studentIds as string[]) : [];
  const toClassName = String(body?.toClassName || "").trim();
  const toSection = String(body?.toSection || "").trim();
  if (studentIds.length === 0 || !toClassName || !toSection) {
    return c.json({ error: "Select students and target class/section." }, 400);
  }
  const division = await c.env.DB.prepare(
    "SELECT id FROM class_divisions WHERE className = ? AND section = ? LIMIT 1"
  )
    .bind(toClassName, toSection)
    .first();
  if (!division) {
    return c.json({ error: `Class ${toClassName} - ${toSection} does not exist.` }, 400);
  }
  const placeholders = studentIds.map(() => "?").join(",");
  await c.env.DB.prepare(
    `UPDATE students SET className = ?, section = ?, updatedAt = datetime('now') WHERE id IN (${placeholders})`
  )
    .bind(toClassName, toSection, ...studentIds)
    .run();
  return c.json({ ok: true });
});

// ---- ADMISSIONS ----
adminCoreRoutes.get("/admissions", async (c) => {
  const { results } = await c.env.DB.prepare(
    "SELECT * FROM admission_enquiries ORDER BY createdAt DESC"
  ).all();
  return c.json({ items: results });
});

adminCoreRoutes.patch("/admissions/:id", async (c) => {
  const body = await c.req.json().catch(() => null);
  const status = z.enum(["PENDING", "CONTACTED", "ADMITTED", "REJECTED"]).parse(body?.status);
  const internalNotes = typeof body?.internalNotes === "string" ? body.internalNotes : null;

  await c.env.DB.prepare(
    "UPDATE admission_enquiries SET status = ?, internalNotes = COALESCE(?, internalNotes), updatedAt = datetime('now') WHERE id = ?"
  )
    .bind(status, internalNotes, c.req.param("id"))
    .run();
  return c.json({ ok: true });
});

// ---- NOTICES ----
adminCoreRoutes.get("/notices", async (c) => {
  const { results } = await c.env.DB.prepare("SELECT * FROM notices ORDER BY createdAt DESC").all();
  return c.json({ items: results.map((r) => ({ ...r, isPublished: Boolean(r.isPublished) })) });
});

const noticeSchema = z.object({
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
  const user = c.get("user");
  const id = createId("not");
  const publishedAt = d.isPublished ? new Date().toISOString() : null;

  await c.env.DB.prepare(
    `INSERT INTO notices (id, title, content, audience, isPublished, attachmentUrl, postedById, publishedAt)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  )
    .bind(id, d.title, d.content, d.audience, d.isPublished ? 1 : 0, d.attachmentUrl ?? null, user.id, publishedAt)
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
