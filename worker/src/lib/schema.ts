import { createId } from "./utils";

let schemaEnsured = false;

export function currentAcademicYear(): string {
  const now = new Date();
  const startYear = now.getMonth() >= 5 ? now.getFullYear() : now.getFullYear() - 1;
  return `${startYear}-${String((startYear + 1) % 100).padStart(2, "0")}`;
}

async function addColumnIfMissing(db: D1Database, table: string, column: string, definition: string) {
  const info = await db.prepare(`PRAGMA table_info(${table})`).all<{ name: string }>();
  if (!info.results.some((col) => col.name === column)) {
    await db.prepare(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`).run();
  }
}

/**
 * Ensures academic-year isolation tables and columns exist on existing D1 databases
 * and backfills student_enrollments for any legacy student rows.
 */
export async function ensureAcademicYearSchema(db: D1Database): Promise<void> {
  if (schemaEnsured) return;

  const defaultYear = currentAcademicYear();

  await db
    .prepare(
      `CREATE TABLE IF NOT EXISTS student_enrollments (
        id TEXT PRIMARY KEY,
        studentId TEXT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
        academicYear TEXT NOT NULL DEFAULT '${defaultYear}',
        className TEXT NOT NULL,
        section TEXT NOT NULL,
        rollNo TEXT,
        status TEXT NOT NULL DEFAULT 'ACTIVE',
        createdAt TEXT NOT NULL DEFAULT (datetime('now')),
        updatedAt TEXT NOT NULL DEFAULT (datetime('now')),
        UNIQUE (studentId, academicYear)
      )`
    )
    .run();

  await db
    .prepare(
      `CREATE INDEX IF NOT EXISTS idx_enrollments_year_class ON student_enrollments (academicYear, className, section)`
    )
    .run();

  await Promise.all([
    addColumnIfMissing(db, "admission_enquiries", "academicYear", `TEXT NOT NULL DEFAULT '${defaultYear}'`),
    addColumnIfMissing(db, "academic_calendar", "academicYear", `TEXT NOT NULL DEFAULT '${defaultYear}'`),
    addColumnIfMissing(db, "notices", "academicYear", `TEXT NOT NULL DEFAULT '${defaultYear}'`),
    addColumnIfMissing(db, "issued_certificates", "academicYear", `TEXT NOT NULL DEFAULT '${defaultYear}'`),
  ]);

  // Backfill enrollment rows for any students that don't have one yet.
  const { results: missing } = await db
    .prepare(
      `SELECT s.id, s.className, s.section, s.rollNo, s.isActive
       FROM students s
       LEFT JOIN student_enrollments se ON se.studentId = s.id
       WHERE se.id IS NULL`
    )
    .all<{ id: string; className: string; section: string; rollNo: string | null; isActive: number }>();

  if (missing.length > 0) {
    const stmts = missing.map((s) =>
      db
        .prepare(
          `INSERT OR IGNORE INTO student_enrollments (id, studentId, academicYear, className, section, rollNo, status)
           VALUES (?, ?, ?, ?, ?, ?, ?)`
        )
        .bind(createId("enr"), s.id, defaultYear, s.className, s.section, s.rollNo, s.isActive ? "ACTIVE" : "INACTIVE")
    );
    await db.batch(stmts);
  }

  schemaEnsured = true;
}
