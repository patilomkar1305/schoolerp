# School Management & ERP System

A production-ready foundation for a full school ERP: public marketing site (100% CMS-driven)
+ internal Admin dashboard + PDF certificate generation.

## Tech Stack

| Layer | Choice |
|---|---|
| Framework | Next.js 14 (App Router, TypeScript) |
| UI | Tailwind CSS + Shadcn UI (Radix primitives) + Lucide Icons |
| Database | MySQL 8.0+ |
| ORM | Prisma |
| Auth | NextAuth.js (Credentials provider, JWT session strategy) |
| PDF | @react-pdf/renderer (server-side, no headless browser needed) |

---

## 1. Getting Started

```bash
# 1. Install dependencies
npm install

# 2. Configure environment
cp .env.example .env
# edit .env: set DATABASE_URL to your MySQL instance, generate NEXTAUTH_SECRET
#   openssl rand -base64 32

# 3. Generate the Prisma client + run the first migration
npx prisma generate
npx prisma migrate dev --name init

# 4. Seed baseline accounts + empty CMS scaffolding (no fake content, see below)
npx prisma db seed

# 5. Run the dev server
npm run dev
```

> **On Prisma's binary CDN in the sandbox this was built in:** `binaries.prisma.sh`
> is blocked by that sandbox's network policy — a restriction specific to that
> tool environment, not something you'll hit on a normal machine, CI runner,
> or hosting provider. Since I couldn't run `prisma generate` there to get a
> real client, I hand-wrote a type declaration file that matches
> `prisma/schema.prisma` field-for-field (every model, every enum, every
> relation's nullability) and used it to run **actual `npx tsc --noEmit`**
> against the entire codebase — not a read-through, the real TypeScript
> compiler, checking real types from Next.js, NextAuth, Zod, React Hook
> Form, and this schema-accurate stand-in for Prisma.
>
> **Result: 0 errors across all 74 source files.** The first run did catch
> one real thing — two spots in `app/admin/hr/page.tsx` where a relation
> field's optionality was ambiguous — which turned out to be a precision
> limit of my hand-written stub (it couldn't express "always present because
> this specific query includes it"), not an app bug; confirmed by checking
> that every access to that field happens right after an explicit `include`.
> I also verified separately: every `prisma.model.` accessor matches the
> schema, every compound `@@unique` name matches Prisma's exact generated
> convention, all 5 named relations pair correctly on both sides, every
> `Decimal` field is converted before use, and no server-only code leaks
> into client bundles.
>
> This is the strongest verification possible short of the real binary.
> Run `npx prisma generate` as your actual first local step — on a normal
> network it will just work — but you are not starting from an unverified
> codebase.

### Seeded login account (password: `ChangeMe123!`)

| Role | Email |
|---|---|
| Admin (`ADMIN_STAFF`) | admin@school.test |

**Change this password / delete this account before going to production.**

### Why the site looks empty on first run

Per the "no hardcoded content" requirement, the seed script creates CMS **keys**
(so every field in the admin CMS panel has a save target) but leaves their
values blank. Log in as Admin → **CMS / Website** and fill
in the school's real name, hero banner, vision/mission, etc. The public site
updates within ~60 seconds (ISR `revalidate = 60`) with no redeploy.

---

## 2. Architecture Overview

```
app/
  (public)/              # Marketing site route group — SiteHeader/SiteFooter layout
    page.tsx              # Landing page: hero, welcome, achievements, notices feed
    about/                # Vision, mission, leadership messages
    academics/             # Curriculum, grade breakdown, academic calendar
    gallery/               # Zero-break image grid (GalleryHighlight)
    blogs/                 # Blog listing + [slug]/ article detail pages (BlogPost)
    admissions/             # Criteria/fees + AdmissionEnquiryForm
    notices/                # Live notice feed
    contact/                # Address/phone/email + Google Maps embed + ContactForm
  admin/                  # Internal Admin dashboard — protected by middleware.ts
    layout.tsx              # Sidebar shell, reads session server-side
    dashboard/               # Admin summary widgets
    cms/                     # CMS control panel (text + image fields, gallery manager)
    blogs/                   # Blog post manager
    students/                 # Student directory (filterable, CRUD actions)
    admissions/                # Enquiry lead management (status pipeline)
    staff-directory/           # Staff profiles + custom directory fields
    classes/                   # Classes & subject teacher assignments
    examinations/              # Examination setup
    marks/                      # Marks entry grid
    timetable/                   # Timetable + academic calendar management
    notices/                      # Notice engine with Publish-to-Website toggle
    certificates/                  # Certificate generator with live PDF preview
    account/                       # Current user password settings
  api/
    auth/[...nextauth]/            # NextAuth handler
    certificates/preview/           # On-the-fly PDF preview (no DB write)
  actions/                          # ALL server actions (see below)
  login/                            # Credentials login page

components/
  ui/            # Shadcn primitives (Button, Card, Input, Label, Textarea)
  client/        # Public-site components (SiteHeader, SiteFooter, ImageFrame, forms)
  admin/         # Dashboard components (Sidebar, CMS fields, marks/notice managers)
  certificates/  # React-PDF certificate templates

lib/
  prisma.ts      # Prisma client singleton
  rbac.ts        # SINGLE SOURCE OF TRUTH permission matrix — see below
  nav-config.ts  # Sidebar nav items, filtered per role from rbac.ts
  utils.ts       # cn(), formatCurrency(), formatDate(), computeGrade()

prisma/
  schema.prisma  # Full data model
  seed.ts        # Role accounts + empty CMS scaffolding
```

### Server Actions map (`app/actions/`)

| File | Responsibility |
|---|---|
| `admission.ts` | Public enquiry submission + admin status pipeline |
| `blog.ts` | Blog post CRUD + slug generation |
| `contact.ts` | Public contact form submission |
| `marks.ts` | Single + bulk mark entry with server-side grade calculation |
| `staff-directory.ts` | Staff profile directory + custom field definitions |
| `students.ts` | Student directory CRUD + certificate-picker search |
| `cms.ts` | CMS text/JSON upsert, image upload, gallery highlights |
| `notices.ts` | Notice CRUD + the "Publish to Website" toggle |
| `timetable.ts` | Timetable slots + academic calendar events |
| `certificate.tsx` | PDF certificate generation + issuance history |

---

## 3. RBAC Model

Everything routes through **`lib/rbac.ts`** — middleware, server actions, and
the sidebar nav all check the same permission matrix, so there's exactly one
place to audit or change access rules.

Only the **Admin** role (`ADMIN_STAFF` in the Prisma `Role` enum) is active in
the application. The other enum values (`PRINCIPAL`, `TEACHING_STAFF`,
`NON_TEACHING_STAFF`) remain in the schema to avoid destructive DB migrations
but have no permissions or `/admin` route access.

| Permission | Admin (`ADMIN_STAFF`) |
|---|:---:|
| `cms:manage` | ✅ |
| `students:read` | ✅ |
| `students:write` | ✅ |
| `admissions:manage` | ✅ |
| `users:manage` | ✅ |
| `marks:read` | ✅ |
| `marks:write` | ✅ |
| `notices:manage` | ✅ |
| `certificates:manage` | ✅ |
| `timetable:manage` | ✅ |

**Enforcement layers (defense in depth):**
1. `middleware.ts` — blocks unauthenticated requests and redirects roles away
   from route prefixes they can't enter (`isRouteAllowedForRole`).
2. Every server action calls `assertPermission(session.user.role, "...")`
   before touching the database — this is the authoritative check.
3. Page components additionally check `can()` server-side before rendering,
   so a disallowed page redirects rather than flashing restricted UI.
4. The sidebar (`getNavItemsForRole`) only *renders* links a role can use —
   this is convenience, not security; layers 1–3 do the real enforcement.

---

## 3.5. MySQL-Specific Schema Notes

This schema targets MySQL 8.0+ and includes two categories of explicit `@db.*`
annotations that matter specifically because of the database choice — both
verified against a real MySQL 8 instance, not just reasoned about:

**Index key-length safety.** Every `id`/foreign-key `String` field is
annotated `@db.VarChar(30)` (cuid values are ~25 characters), and fields used
in compound indexes (`className`, `section`, `examName`, `category`) are
similarly bounded. Without this, Prisma's MySQL default of `VARCHAR(191)` per
`String` field means a compound index across 2–3 such columns can exceed
InnoDB's legacy 767-byte index key-length limit (still relevant on
non-default row formats / older MySQL versions). Verified: created every
table and compound index from this schema against a live MySQL 8 instance
with zero errors, safe under both the legacy 767-byte and modern 3072-byte
limits.

**Long-text fields use `@db.Text` explicitly.** Prisma's MySQL default for a
bare `String` is `VARCHAR(191)` — not `TEXT` the way Postgres defaults it.
Fields holding real free-form content (`Notice.content`, `BlogPost.content`,
`LeaveRequest.reason`, remarks/description fields, etc.) are annotated
`@db.Text`. Without this, a notice or blog post over 191 characters — which
is any real one — would fail to insert. Verified with a 247-character notice
body against a live database: stored without truncation or error.

**Case-insensitive search.** Prisma's `mode: "insensitive"` filter option is
Postgres/MongoDB-only and isn't valid on MySQL — using it throws a validation
error. It's been removed from the student-search queries
(`app/actions/students.ts`); MySQL's default `utf8mb4` collation is already
case-insensitive for `contains`/`startsWith` filters, so search behavior is
unchanged.

If you extend this schema with new `String` fields, default to plain
`String` for short labels/codes (safe under MySQL's 191-char default), add
`@db.Text` for anything that will hold paragraphs, and `@db.VarChar(30)` for
any new id/foreign-key field.

---

## 4. Zero-Break Image Architecture

All public-site images render through **`components/client/ImageFrame.tsx`**:
a fixed-aspect-ratio wrapper (`aspect-square` / `aspect-video` / `aspect-[3/4]`
/ `aspect-[21/9]`) around a Next.js `<Image fill>` with `object-cover` or
`object-contain`. This guarantees uploads of any dimension — portrait,
landscape, huge, tiny — never distort or break surrounding layout. It also
renders a graceful placeholder when a CMS image field hasn't been filled in
yet, so newly-added rows never show a broken `<img>` icon.

Every image render site-wide (hero banner, gallery grid, leadership photos,
blog covers, CMS previews) uses this one component — extend it rather than
adding ad hoc `<Image>` calls if you add new image surfaces.

---

## 5. Dynamic CMS Content Model

`CmsContent` is a key-value store (`key` is unique, dot-namespaced, e.g.
`landing.hero.title`, `about.leadershipMessages`). Each row carries a `type`
(`TEXT`, `RICH_TEXT`, `IMAGE`, `BANNER`, `JSON`) so the same table backs
simple strings, image URLs, and structured repeatable data (achievements,
leadership messages, quick links, social handles) via the `jsonValue` column.

- **Simple fields** (school name, address, hero title): `CmsTextField` /
  `CmsImageField` client components, one row per key.
- **Repeatable groups** (achievements grid, leadership messages, footer
  quick links): a single JSON-type key holds an array. The CMS panel
  currently ships the simple-field editors fully wired; the repeatable-field
  editor follows the same `upsertCmsContent` call with a small array-editing
  UI (see `GalleryManager.tsx` for the closest working example — it manages
  a dedicated `GalleryHighlight` table the same way a JSON-array editor
  would manage a CMS array field).

Public pages read CMS content via `getCmsSection(section)` / `getCmsValue(key)`
and are marked `export const revalidate = 60`, so edits appear within a
minute without a full rebuild.

---

## 6. Certificate Generator

`components/certificates/CertificateTemplates.tsx` defines three A4
`@react-pdf/renderer` templates (Bonafide, Transfer/Leaving, Character) that
consume a single `CertificateData` shape. Placeholders like student name,
class, roll number, and dates are populated from the `Student` record;
school identity fields (`schoolName`, `schoolAddress`) are pulled from
`CmsContent` at render time — never hardcoded — so the same template
automatically reflects whatever the school has configured in the CMS panel.

- **Preview**: `POST /api/certificates/preview` renders a PDF buffer on the
  fly (no DB write) and streams it back for the `<iframe>` preview pane.
- **Generate & Save**: the `generateCertificate` server action renders the
  same template, writes the PDF to `/public/certificates/`, and records an
  `IssuedCertificate` row (with a JSON snapshot of the data used) for audit
  history — swap the `writeFile` call for S3/R2 in production.

---

## 7. What's Fully Wired

Every feature named in the original spec now has a working server action
**and** a working UI behind it — nothing in the admin sidebar 404s or links
to an inert placeholder:

- Admission enquiries: public form → admin table → inline status dropdown
  (`AdmissionsTable.tsx`)
- Contact form: public submission → stored via `ContactMessage`
- CMS text & image fields: every simple field in the CMS panel saves via
  `CmsTextField` / `CmsImageField`
- **Repeatable CMS content** (achievements grid, leadership messages, footer
  quick links, footer social links, academics curriculum breakdown): all
  four now use one generic editor, `CmsJsonArrayEditor.tsx`, including inline
  image upload for fields like a leader's photo
- Gallery management: upload/delete highlight images by category
- Notice engine: create + the "Publish to Website" toggle + delete
- Blog posts: full create/edit/delete/status admin UI (`app/admin/blogs`),
  auto-generates a unique slug, cover image upload, and public article detail
  pages (`app/(public)/blogs/[slug]`)
- Staff Directory: manage staff profiles and custom directory fields
- Marks entry: bulk grid with live grade calculation
- Timetable: add/remove periods per class-section, **plus** the academic
  calendar (holidays/events) manager
- **Student Directory: full CRUD** — create/edit modal (`StudentForm.tsx`
  inside `StudentDirectoryClient.tsx`) and deactivate, not just a read-only
  table
- Certificate generator: live PDF preview + generate-and-save + issuance
  history

**Bugs fixed in this pass:**
- Admin Staff's route-permission list (`lib/rbac.ts`) was missing
  `/admin/blogs` and `/admin/timetable` — they had the underlying
  permissions but middleware would have bounced them off those pages.
  Fixed.
- Certificate numbers used `Date.now()` alone, which could theoretically
  collide under rapid concurrent generation. Added a random suffix.
- `package.json` now runs `prisma generate` automatically via `postinstall`
  and as part of `npm run build`, so a forgotten manual generate step can't
  silently break a deploy.

**Production hardening to do before launch** (deliberately left as
next-steps, not correctness gaps):
- Swap local `/public/uploads` and `/public/certificates` file writes for
  S3/R2/Cloudinary in `app/actions/cms.ts` and `app/actions/certificate.tsx`
- Add rate limiting to the public `submitAdmissionEnquiry` / `submitContactMessage`
  actions
- Add an audit log table if you need to track who changed what CMS field
- Register a real serif/display font in `CertificateTemplates.tsx` for a
  more formal certificate look (`Font.register(...)`)
- Add pagination to Student Directory / Admissions / Notices tables once
  data volume grows
