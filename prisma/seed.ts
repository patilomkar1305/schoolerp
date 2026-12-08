import { PrismaClient, Role, CmsSectionType } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

/**
 * This seed script intentionally creates ONLY the operational scaffolding
 * needed to log in and start using the CMS panel:
 *   - One login account per role (so RBAC can be tested immediately)
 *   - Empty CMS content ROWS (key + label only, no textValue) so every
 *     admin CMS field renders with a save target from the first load.
 *
 * It does NOT insert placeholder school names, fake achievements, or
 * sample marketing copy — that content must be entered by the school
 * through the Admin CMS panel, per the "no hardcoded content" requirement.
 */
async function main() {
  const defaultPassword = await bcrypt.hash("ChangeMe123!", 10);

  const roleAccounts: { name: string; email: string; role: Role }[] = [
    { name: "Admin Account", email: "admin@school.test", role: Role.ADMIN_STAFF },
  ];

  for (const account of roleAccounts) {
    const user = await prisma.user.upsert({
      where: { email: account.email },
      update: {},
      create: {
        name: account.name,
        email: account.email,
        passwordHash: defaultPassword,
        role: account.role,
      },
    });

    const designation = "Admin";
    await prisma.staffProfile.upsert({
      where: { userId: user.id },
      update: {},
      create: {
        userId: user.id,
        employeeCode: `EMP-${user.id.slice(0, 6).toUpperCase()}`,
        designation,
      },
    });
  }

  const cmsScaffold: { key: string; section: string; type: CmsSectionType; label: string }[] = [
    { key: "org.schoolName", section: "org", type: CmsSectionType.TEXT, label: "School Name" },
    { key: "org.logo", section: "org", type: CmsSectionType.IMAGE, label: "Logo" },
    { key: "org.address", section: "org", type: CmsSectionType.TEXT, label: "Address" },
    { key: "org.phone", section: "org", type: CmsSectionType.TEXT, label: "Phone" },
    { key: "org.email", section: "org", type: CmsSectionType.TEXT, label: "Email" },
    { key: "org.mapEmbedUrl", section: "org", type: CmsSectionType.TEXT, label: "Map Embed URL" },
    { key: "landing.hero.title", section: "landing", type: CmsSectionType.TEXT, label: "Hero Title" },
    { key: "landing.hero.subtitle", section: "landing", type: CmsSectionType.TEXT, label: "Hero Subtitle" },
    { key: "landing.hero.image", section: "landing", type: CmsSectionType.IMAGE, label: "Hero Banner Image" },
    { key: "landing.welcome.heading", section: "landing", type: CmsSectionType.TEXT, label: "Welcome Heading" },
    { key: "landing.welcome.body", section: "landing", type: CmsSectionType.TEXT, label: "Welcome Body" },
    { key: "landing.welcome.image", section: "landing", type: CmsSectionType.IMAGE, label: "Welcome Image" },
    { key: "landing.achievements", section: "landing", type: CmsSectionType.JSON, label: "Achievements Grid" },
    { key: "about.vision", section: "about", type: CmsSectionType.TEXT, label: "Vision" },
    { key: "about.mission", section: "about", type: CmsSectionType.TEXT, label: "Mission" },
    { key: "about.leadershipMessages", section: "about", type: CmsSectionType.JSON, label: "Leadership Messages" },
    { key: "academics.overview", section: "academics", type: CmsSectionType.TEXT, label: "Academics Overview" },
    { key: "academics.curriculum", section: "academics", type: CmsSectionType.JSON, label: "Grade / Curriculum Breakdown" },
    { key: "admissions.criteria", section: "admissions", type: CmsSectionType.TEXT, label: "Eligibility Criteria" },
    { key: "admissions.feeDetails", section: "admissions", type: CmsSectionType.TEXT, label: "Fee Details" },
    { key: "footer.copyright", section: "footer", type: CmsSectionType.TEXT, label: "Copyright Text" },
    { key: "footer.quickLinks", section: "footer", type: CmsSectionType.JSON, label: "Quick Links" },
    { key: "footer.socialLinks", section: "footer", type: CmsSectionType.JSON, label: "Social Links" },
    { key: "auth.loginBanner.image", section: "auth", type: CmsSectionType.IMAGE, label: "Login Page Banner" },
    { key: "auth.loginBanner.caption", section: "auth", type: CmsSectionType.TEXT, label: "Banner Caption" },
  ];

  for (const entry of cmsScaffold) {
    await prisma.cmsContent.upsert({
      where: { key: entry.key },
      update: {},
      create: entry,
    });
  }

  console.log("Seed complete. Default password for all accounts: ChangeMe123!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });