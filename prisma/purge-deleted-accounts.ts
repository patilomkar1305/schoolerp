/**
 * Permanently removes accounts that were soft-deleted more than
 * DELETION_RECOVERY_WINDOW_DAYS (30) days ago.
 *
 * IMPORTANT — this does not run automatically. Next.js has no built-in
 * scheduler, so "permanent after 30 days" only actually happens if
 * something calls this script on a schedule. Two practical options:
 *
 *   1. Windows Task Scheduler: create a daily task that runs
 *      `npx tsx prisma/purge-deleted-accounts.ts` from this project folder.
 *   2. Run it manually every so often: `npx tsx prisma/purge-deleted-accounts.ts`
 *
 * Until you set up one of those, deleted accounts stay recoverable
 * indefinitely (which is a safe default — nothing is silently lost) but
 * "permanent after 30 days" is a promise this script keeps, not the app
 * by itself.
 *
 * SAFETY NOTE: some accounts can't be hard-deleted even past 30 days —
 * if they've entered marks, posted notices, authored a blog post, issued
 * a certificate, etc., the database's foreign-key constraints correctly
 * refuse to delete them (deleting the account would either orphan or
 * cascade-delete that historical data, which we don't want). This script
 * detects that, skips those accounts, and reports them so you know they
 * were left alone rather than silently failing.
 */
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

// Kept in sync with app/actions/accounts.ts's DELETION_RECOVERY_WINDOW_DAYS
// by hand (not imported) — this file deliberately avoids importing from a
// "use server" action file, since that's meant to run inside Next.js's
// server-action pipeline, not as a standalone script.
const DELETION_RECOVERY_WINDOW_DAYS = 30;

async function main() {
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - DELETION_RECOVERY_WINDOW_DAYS);

  const eligible = await prisma.user.findMany({
    where: { deletedAt: { lte: cutoff } },
  });

  if (eligible.length === 0) {
    console.log("No accounts are past the 30-day recovery window. Nothing to purge.");
    return;
  }

  console.log(`Found ${eligible.length} account(s) past the recovery window. Attempting permanent removal...`);

  let purged = 0;
  let skipped = 0;

  for (const user of eligible) {
    try {
      // StaffProfile (and its attendance/salary/leave rows) cascade-delete
      // automatically via the schema's onDelete: Cascade. Marks entered,
      // notices posted, blog posts authored, certificates issued, and CMS
      // edits made by this user do NOT cascade — if any exist, this throws
      // a foreign-key error and we leave the account alone.
      await prisma.user.delete({ where: { id: user.id } });
      console.log(`  Purged: ${user.email} (deleted ${user.deletedAt?.toDateString()})`);
      purged++;
    } catch (err) {
      console.warn(
        `  Skipped: ${user.email} — has historical records (marks/notices/blog posts/certificates) that would be lost. Left soft-deleted.`
      );
      skipped++;
    }
  }

  console.log(`\nDone. Permanently removed: ${purged}. Skipped (has history): ${skipped}.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());