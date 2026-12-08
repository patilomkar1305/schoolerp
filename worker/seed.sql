-- Default Admin account (email: admin@school.test, password: ChangeMe123!)
INSERT OR IGNORE INTO users (id, name, email, passwordHash, role, isActive)
VALUES (
  'usr_admin_seed_01',
  'Admin Account',
  'admin@school.test',
  '$2a$10$7G14qt1GSrBNs.DnllljWuxMV7Ok2jVHcmPXmVFMFe2W/YlxtjscW',
  'ADMIN_STAFF',
  1
);

INSERT OR IGNORE INTO staff_profiles (id, userId, employeeCode, designation)
VALUES (
  'stp_admin_seed_01',
  'usr_admin_seed_01',
  'EMP-0001',
  'Admin'
);

-- Baseline CMS keys (blank values until configured in Admin -> CMS)
INSERT OR IGNORE INTO cms_content (id, key, section, type, label) VALUES
  ('cms_01', 'org.schoolName', 'org', 'TEXT', 'School Name'),
  ('cms_02', 'org.logo', 'org', 'IMAGE', 'Logo'),
  ('cms_03', 'org.address', 'org', 'TEXT', 'Address'),
  ('cms_04', 'org.phone', 'org', 'TEXT', 'Phone'),
  ('cms_05', 'org.email', 'org', 'TEXT', 'Email'),
  ('cms_06', 'org.mapEmbedUrl', 'org', 'TEXT', 'Map Embed URL'),
  ('cms_07', 'landing.hero.title', 'landing', 'TEXT', 'Hero Title'),
  ('cms_08', 'landing.hero.subtitle', 'landing', 'TEXT', 'Hero Subtitle'),
  ('cms_09', 'landing.hero.image', 'landing', 'IMAGE', 'Hero Banner Image'),
  ('cms_10', 'landing.welcome.heading', 'landing', 'TEXT', 'Welcome Heading'),
  ('cms_11', 'landing.welcome.body', 'landing', 'TEXT', 'Welcome Body'),
  ('cms_12', 'landing.welcome.image', 'landing', 'IMAGE', 'Welcome Image'),
  ('cms_13', 'landing.achievements', 'landing', 'JSON', 'Achievements Grid'),
  ('cms_14', 'about.vision', 'about', 'TEXT', 'Vision'),
  ('cms_15', 'about.mission', 'about', 'TEXT', 'Mission'),
  ('cms_16', 'about.leadershipMessages', 'about', 'JSON', 'Leadership Messages'),
  ('cms_17', 'academics.overview', 'academics', 'TEXT', 'Academics Overview'),
  ('cms_18', 'academics.curriculum', 'academics', 'JSON', 'Grade / Curriculum Breakdown'),
  ('cms_19', 'admissions.criteria', 'admissions', 'TEXT', 'Eligibility Criteria'),
  ('cms_20', 'admissions.feeDetails', 'admissions', 'TEXT', 'Fee Details'),
  ('cms_21', 'footer.copyright', 'footer', 'TEXT', 'Copyright Text'),
  ('cms_22', 'footer.quickLinks', 'footer', 'JSON', 'Quick Links'),
  ('cms_23', 'footer.socialLinks', 'footer', 'JSON', 'Social Links'),
  ('cms_24', 'auth.loginBanner.image', 'auth', 'IMAGE', 'Login Page Banner'),
  ('cms_25', 'auth.loginBanner.caption', 'auth', 'TEXT', 'Banner Caption');
