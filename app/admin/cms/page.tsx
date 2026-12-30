"use client";

import { useEffect, useState } from "react";
import { apiFetch, getStoredAcademicYear, type CmsEntry } from "@/lib/api";
import { academicYearOf } from "@/lib/academic-year";
import { CmsTextField } from "@/components/admin/CmsTextField";
import { CmsImageField } from "@/components/admin/CmsImageField";
import { CmsJsonArrayEditor } from "@/components/admin/CmsJsonArrayEditor";
import { GalleryManager } from "@/components/admin/GalleryManager";
import { CalendarEventManager } from "@/components/admin/CalendarEventManager";
import { CmsTabs } from "@/components/admin/CmsTabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface CalendarEventItem {
  id: string;
  title: string;
  startDate: string;
  endDate: string;
  isHoliday: boolean;
}

export default function AdminCmsPage() {
  const [allCms, setAllCms] = useState<CmsEntry[]>([]);
  const [calendarEvents, setCalendarEvents] = useState<CalendarEventItem[]>([]);

  useEffect(() => {
    const year = getStoredAcademicYear(academicYearOf());
    Promise.all([
      apiFetch<{ items: CmsEntry[] }>("/api/public/cms"),
      apiFetch<{ items: CalendarEventItem[] }>(`/api/public/calendar?year=${encodeURIComponent(year)}`),
    ])
      .then(([cmsRes, calRes]) => {
        setAllCms(cmsRes.items);
        setCalendarEvents(calRes.items);
      })
      .catch(() => {});
  }, []);

  const orgContent = allCms.filter((c) => c.section === "org");
  const landingContent = allCms.filter((c) => c.section === "landing");
  const aboutContent = allCms.filter((c) => c.section === "about");
  const admissionsContent = allCms.filter((c) => c.section === "admissions");
  const footerContent = allCms.filter((c) => c.section === "footer");
  const academicsContent = allCms.filter((c) => c.section === "academics");
  const authContent = allCms.filter((c) => c.section === "auth");

  const findText = (list: CmsEntry[], key: string) =>
    list.find((c) => c.key === key)?.textValue ?? "";
  const findImage = (list: CmsEntry[], key: string) =>
    list.find((c) => c.key === key)?.imageUrl ?? null;
  const findJson = (list: CmsEntry[], key: string) =>
    (list.find((c) => c.key === key)?.jsonValue as Record<string, string>[] | null) ?? [];

  return (
    <div className="max-w-4xl">
      <div className="mb-8">
        <h1 className="font-display text-2xl font-bold text-primary">Website CMS</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Everything edited here updates the public website within about a minute.
        </p>
      </div>

      <CmsTabs
        tabs={[
          {
            id: "identity",
            label: "School Identity",
            content: (
              <Card>
                <CardHeader>
                  <CardTitle>School Identity</CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                  <CmsTextField cmsKey="org.schoolName" section="org" label="School Name" initialValue={findText(orgContent, "org.schoolName")} multiline={false} />
                  <CmsImageField cmsKey="org.logo" section="org" label="Logo" initialUrl={findImage(orgContent, "org.logo")} ratio="square" />
                </CardContent>
              </Card>
            ),
          },
          {
            id: "landing",
            label: "Landing Page",
            content: (
              <Card>
                <CardHeader>
                  <CardTitle>Landing Page</CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                  <CmsImageField cmsKey="landing.hero.image" section="landing" label="Hero Banner Image" initialUrl={findImage(landingContent, "landing.hero.image")} ratio="wide" />
                  <CmsTextField cmsKey="landing.hero.title" section="landing" label="Hero Title" initialValue={findText(landingContent, "landing.hero.title")} multiline={false} />
                  <CmsTextField cmsKey="landing.hero.subtitle" section="landing" label="Hero Subtitle" initialValue={findText(landingContent, "landing.hero.subtitle")} />
                  <CmsImageField cmsKey="landing.welcome.image" section="landing" label="Welcome Section Image" initialUrl={findImage(landingContent, "landing.welcome.image")} ratio="square" />
                  <CmsTextField cmsKey="landing.welcome.heading" section="landing" label="Welcome Heading" initialValue={findText(landingContent, "landing.welcome.heading")} multiline={false} />
                  <CmsTextField cmsKey="landing.welcome.body" section="landing" label="Welcome Body Text" initialValue={findText(landingContent, "landing.welcome.body")} />
                  <CmsJsonArrayEditor
                    cmsKey="landing.achievements"
                    section="landing"
                    label="Achievements Grid"
                    itemLabel="Achievement"
                    initialItems={findJson(landingContent, "landing.achievements")}
                    fields={[
                      { name: "title", label: "Title", type: "text", placeholder: "State Science Fair — 1st Place" },
                      { name: "year", label: "Year", type: "text", placeholder: "2025" },
                      { name: "description", label: "Description", type: "textarea" },
                    ]}
                  />
                </CardContent>
              </Card>
            ),
          },
          {
            id: "about",
            label: "About Us",
            content: (
              <Card>
                <CardHeader>
                  <CardTitle>About Us</CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                  <CmsTextField cmsKey="about.vision" section="about" label="Vision Statement" initialValue={findText(aboutContent, "about.vision")} />
                  <CmsTextField cmsKey="about.mission" section="about" label="Mission Statement" initialValue={findText(aboutContent, "about.mission")} />
                  <CmsJsonArrayEditor
                    cmsKey="about.leadershipMessages"
                    section="about"
                    label="Leadership Messages"
                    itemLabel="Leader"
                    initialItems={findJson(aboutContent, "about.leadershipMessages")}
                    fields={[
                      { name: "photoUrl", label: "Photo", type: "image" },
                      { name: "name", label: "Name", type: "text" },
                      { name: "designation", label: "Designation", type: "text", placeholder: "Principal" },
                      { name: "message", label: "Message", type: "textarea" },
                    ]}
                  />
                </CardContent>
              </Card>
            ),
          },
          {
            id: "academics",
            label: "Academics",
            content: (
              <div className="space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle>Academics Overview</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    <CmsTextField cmsKey="academics.overview" section="academics" label="Academics Overview" initialValue={findText(academicsContent, "academics.overview")} />
                    <CmsJsonArrayEditor
                      cmsKey="academics.curriculum"
                      section="academics"
                      label="Grade / Curriculum Breakdown"
                      itemLabel="Grade"
                      initialItems={findJson(academicsContent, "academics.curriculum")}
                      fields={[
                        { name: "grade", label: "Grade / Class", type: "text", placeholder: "Grade 5" },
                        { name: "description", label: "Description", type: "textarea" },
                        { name: "subjects", label: "Subjects (comma-separated)", type: "text", placeholder: "Math, Science, English" },
                      ]}
                    />
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Academic Calendar</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <CalendarEventManager
                      initialEvents={calendarEvents.map((e) => ({
                        id: e.id,
                        title: e.title,
                        startDate: e.startDate,
                        endDate: e.endDate,
                        isHoliday: e.isHoliday,
                      }))}
                    />
                  </CardContent>
                </Card>
              </div>
            ),
          },
          {
            id: "contact",
            label: "Contact Us",
            content: (
              <div className="space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle>Contact Details</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    <CmsTextField cmsKey="org.address" section="org" label="Address" initialValue={findText(orgContent, "org.address")} />
                    <CmsTextField cmsKey="org.phone" section="org" label="Phone" initialValue={findText(orgContent, "org.phone")} multiline={false} />
                    <CmsTextField cmsKey="org.email" section="org" label="Email" initialValue={findText(orgContent, "org.email")} multiline={false} />
                    <CmsTextField
                      cmsKey="org.mapEmbedUrl"
                      section="org"
                      label="Google Maps Embed URL"
                      initialValue={findText(orgContent, "org.mapEmbedUrl")}
                      multiline={false}
                      placeholder="https://www.google.com/maps/embed?pb=... or paste the <iframe> embed code"
                      helperText="In Google Maps, click Share → Embed a map → Copy HTML (or paste a full google.com/maps/... link). Avoid maps.app.goo.gl short links."
                    />
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader>
                    <CardTitle>Admissions Enquiries</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    <CmsTextField cmsKey="admissions.criteria" section="admissions" label="Eligibility Criteria" initialValue={findText(admissionsContent, "admissions.criteria")} />
                    <CmsTextField cmsKey="admissions.feeDetails" section="admissions" label="Fee Details" initialValue={findText(admissionsContent, "admissions.feeDetails")} />
                  </CardContent>
                </Card>
              </div>
            ),
          },
          {
            id: "footer",
            label: "Footer",
            content: (
              <Card>
                <CardHeader>
                  <CardTitle>Footer</CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                  <CmsTextField cmsKey="footer.copyright" section="footer" label="Copyright Text" initialValue={findText(footerContent, "footer.copyright")} multiline={false} />
                  <CmsJsonArrayEditor
                    cmsKey="footer.quickLinks"
                    section="footer"
                    label="Quick Links"
                    itemLabel="Link"
                    initialItems={findJson(footerContent, "footer.quickLinks")}
                    fields={[
                      { name: "label", label: "Label", type: "text", placeholder: "Admissions" },
                      { name: "href", label: "URL", type: "text", placeholder: "/admissions" },
                    ]}
                  />
                  <CmsJsonArrayEditor
                    cmsKey="footer.socialLinks"
                    section="footer"
                    label="Social Links"
                    itemLabel="Social Link"
                    initialItems={findJson(footerContent, "footer.socialLinks")}
                    fields={[
                      { name: "platform", label: "Platform (facebook / instagram / youtube / twitter)", type: "text" },
                      { name: "url", label: "Profile URL", type: "text" },
                    ]}
                  />
                </CardContent>
              </Card>
            ),
          },
          {
            id: "gallery",
            label: "Gallery",
            content: (
              <Card>
                <CardHeader>
                  <CardTitle>Gallery / Highlights</CardTitle>
                </CardHeader>
                <CardContent>
                  <GalleryManager />
                </CardContent>
              </Card>
            ),
          },
          {
            id: "login",
            label: "Login Page",
            content: (
              <Card>
                <CardHeader>
                  <CardTitle>Staff & Admin Login Banner</CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                  <CmsImageField
                    cmsKey="auth.loginBanner.image"
                    section="auth"
                    label="Login Page Banner"
                    initialUrl={findImage(authContent, "auth.loginBanner.image")}
                    ratio="wide"
                  />
                  <CmsTextField
                    cmsKey="auth.loginBanner.caption"
                    section="auth"
                    label="Banner Caption (optional)"
                    initialValue={findText(authContent, "auth.loginBanner.caption")}
                    multiline={false}
                  />
                </CardContent>
              </Card>
            ),
          },
        ]}
      />
    </div>
  );
}