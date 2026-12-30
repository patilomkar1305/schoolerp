-- Cloudflare D1 (SQLite) schema for School ERP System

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  passwordHash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'ADMIN_STAFF',
  isActive INTEGER NOT NULL DEFAULT 1,
  image TEXT,
  deletedAt TEXT,
  createdAt TEXT NOT NULL DEFAULT (datetime('now')),
  updatedAt TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS staff_profiles (
  id TEXT PRIMARY KEY,
  userId TEXT NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  employeeCode TEXT NOT NULL UNIQUE,
  designation TEXT NOT NULL,
  department TEXT,
  qualification TEXT,
  phone TEXT,
  address TEXT,
  dateOfBirth TEXT,
  dateOfJoining TEXT NOT NULL DEFAULT (datetime('now')),
  bankAccountNo TEXT,
  bankIfsc TEXT,
  photoUrl TEXT,
  customFields TEXT,
  createdAt TEXT NOT NULL DEFAULT (datetime('now')),
  updatedAt TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS staff_custom_field_definitions (
  id TEXT PRIMARY KEY,
  label TEXT NOT NULL UNIQUE,
  "order" INTEGER NOT NULL DEFAULT 0,
  createdAt TEXT NOT NULL DEFAULT (datetime('now')),
  deletedAt TEXT
);

CREATE TABLE IF NOT EXISTS class_divisions (
  id TEXT PRIMARY KEY,
  className TEXT NOT NULL,
  section TEXT NOT NULL,
  createdAt TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (className, section)
);

CREATE TABLE IF NOT EXISTS class_teachers (
  id TEXT PRIMARY KEY,
  academicYear TEXT NOT NULL DEFAULT '2026-27',
  className TEXT NOT NULL,
  section TEXT NOT NULL,
  staffProfileId TEXT NOT NULL REFERENCES staff_profiles(id) ON DELETE CASCADE,
  createdAt TEXT NOT NULL DEFAULT (datetime('now')),
  updatedAt TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (academicYear, className, section)
);

CREATE TABLE IF NOT EXISTS subject_teachers (
  id TEXT PRIMARY KEY,
  academicYear TEXT NOT NULL DEFAULT '2026-27',
  className TEXT NOT NULL,
  section TEXT NOT NULL,
  subjectName TEXT NOT NULL,
  staffProfileId TEXT NOT NULL REFERENCES staff_profiles(id) ON DELETE CASCADE,
  createdAt TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (academicYear, className, section, subjectName)
);

CREATE TABLE IF NOT EXISTS students (
  id TEXT PRIMARY KEY,
  admissionNo TEXT NOT NULL UNIQUE,
  rollNo TEXT,
  firstName TEXT NOT NULL,
  lastName TEXT NOT NULL,
  gender TEXT NOT NULL,
  dateOfBirth TEXT NOT NULL,
  className TEXT NOT NULL,
  section TEXT NOT NULL,
  guardianName TEXT NOT NULL,
  guardianPhone TEXT NOT NULL,
  guardianEmail TEXT,
  address TEXT,
  photoUrl TEXT,
  isActive INTEGER NOT NULL DEFAULT 1,
  admissionDate TEXT NOT NULL DEFAULT (datetime('now')),
  createdAt TEXT NOT NULL DEFAULT (datetime('now')),
  updatedAt TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_students_class_section ON students (className, section);

CREATE TABLE IF NOT EXISTS student_enrollments (
  id TEXT PRIMARY KEY,
  studentId TEXT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  academicYear TEXT NOT NULL DEFAULT '2026-27',
  className TEXT NOT NULL,
  section TEXT NOT NULL,
  rollNo TEXT,
  status TEXT NOT NULL DEFAULT 'ACTIVE',
  createdAt TEXT NOT NULL DEFAULT (datetime('now')),
  updatedAt TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (studentId, academicYear)
);
CREATE INDEX IF NOT EXISTS idx_enrollments_year_class ON student_enrollments (academicYear, className, section);

CREATE TABLE IF NOT EXISTS admission_enquiries (
  id TEXT PRIMARY KEY,
  academicYear TEXT NOT NULL DEFAULT '2026-27',
  studentName TEXT NOT NULL,
  parentName TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT,
  appliedClass TEXT NOT NULL,
  message TEXT,
  status TEXT NOT NULL DEFAULT 'PENDING',
  internalNotes TEXT,
  createdAt TEXT NOT NULL DEFAULT (datetime('now')),
  updatedAt TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS examinations (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  academicYear TEXT NOT NULL DEFAULT '2026-27',
  createdAt TEXT NOT NULL DEFAULT (datetime('now')),
  updatedAt TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (name, academicYear)
);

CREATE TABLE IF NOT EXISTS examination_subjects (
  id TEXT PRIMARY KEY,
  examinationId TEXT NOT NULL REFERENCES examinations(id) ON DELETE CASCADE,
  subjectName TEXT NOT NULL,
  className TEXT NOT NULL,
  maxMarks INTEGER NOT NULL DEFAULT 100,
  passMarks INTEGER NOT NULL DEFAULT 35,
  examDate TEXT,
  customFields TEXT,
  createdAt TEXT NOT NULL DEFAULT (datetime('now')),
  updatedAt TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (examinationId, subjectName, className)
);

CREATE TABLE IF NOT EXISTS marks (
  id TEXT PRIMARY KEY,
  studentId TEXT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  examinationSubjectId TEXT NOT NULL REFERENCES examination_subjects(id) ON DELETE CASCADE,
  marksObtained REAL NOT NULL,
  grade TEXT,
  remarks TEXT,
  enteredById TEXT NOT NULL REFERENCES users(id),
  createdAt TEXT NOT NULL DEFAULT (datetime('now')),
  updatedAt TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (studentId, examinationSubjectId)
);

CREATE TABLE IF NOT EXISTS timetables (
  id TEXT PRIMARY KEY,
  className TEXT NOT NULL,
  section TEXT NOT NULL,
  academicYear TEXT NOT NULL DEFAULT '2026-27',
  dayOfWeek INTEGER NOT NULL,
  periodNumber INTEGER NOT NULL,
  subjectName TEXT NOT NULL,
  staffProfileId TEXT REFERENCES staff_profiles(id),
  startTime TEXT NOT NULL,
  endTime TEXT NOT NULL,
  createdAt TEXT NOT NULL DEFAULT (datetime('now')),
  updatedAt TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_timetables_lookup ON timetables (academicYear, className, section);

CREATE TABLE IF NOT EXISTS academic_calendar (
  id TEXT PRIMARY KEY,
  academicYear TEXT NOT NULL DEFAULT '2026-27',
  title TEXT NOT NULL,
  description TEXT,
  startDate TEXT NOT NULL,
  endDate TEXT NOT NULL,
  isHoliday INTEGER NOT NULL DEFAULT 0,
  createdAt TEXT NOT NULL DEFAULT (datetime('now')),
  updatedAt TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS notices (
  id TEXT PRIMARY KEY,
  academicYear TEXT NOT NULL DEFAULT '2026-27',
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  audience TEXT NOT NULL DEFAULT 'ALL',
  isPublished INTEGER NOT NULL DEFAULT 0,
  attachmentUrl TEXT,
  postedById TEXT NOT NULL REFERENCES users(id),
  publishedAt TEXT,
  createdAt TEXT NOT NULL DEFAULT (datetime('now')),
  updatedAt TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS blog_posts (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  excerpt TEXT,
  content TEXT NOT NULL,
  coverImage TEXT,
  status TEXT NOT NULL DEFAULT 'DRAFT',
  authorId TEXT NOT NULL REFERENCES users(id),
  publishedAt TEXT,
  createdAt TEXT NOT NULL DEFAULT (datetime('now')),
  updatedAt TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS gallery_highlights (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT,
  imageUrl TEXT NOT NULL,
  category TEXT NOT NULL,
  width INTEGER,
  height INTEGER,
  displayOrder INTEGER NOT NULL DEFAULT 0,
  isPublished INTEGER NOT NULL DEFAULT 1,
  createdAt TEXT NOT NULL DEFAULT (datetime('now')),
  updatedAt TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS cms_content (
  id TEXT PRIMARY KEY,
  key TEXT NOT NULL UNIQUE,
  section TEXT NOT NULL,
  type TEXT NOT NULL,
  label TEXT NOT NULL,
  textValue TEXT,
  imageUrl TEXT,
  jsonValue TEXT,
  editedById TEXT REFERENCES users(id),
  createdAt TEXT NOT NULL DEFAULT (datetime('now')),
  updatedAt TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_cms_section ON cms_content (section);

CREATE TABLE IF NOT EXISTS contact_messages (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT,
  subject TEXT,
  message TEXT NOT NULL,
  isRead INTEGER NOT NULL DEFAULT 0,
  createdAt TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS issued_certificates (
  id TEXT PRIMARY KEY,
  studentId TEXT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  academicYear TEXT NOT NULL DEFAULT '2026-27',
  type TEXT NOT NULL,
  certificateNo TEXT NOT NULL UNIQUE,
  issuedDate TEXT NOT NULL DEFAULT (datetime('now')),
  pdfUrl TEXT,
  dataSnapshot TEXT NOT NULL,
  issuedById TEXT NOT NULL REFERENCES users(id),
  createdAt TEXT NOT NULL DEFAULT (datetime('now'))
);
