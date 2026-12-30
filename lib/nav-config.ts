import {
  LayoutDashboard,
  FileText,
  Users,
  UserCog,
  ClipboardList,
  Bell,
  Award,
  CalendarClock,
  Inbox,
  Newspaper,
  KeyRound,
  ListChecks,
  Mail,
  FileSpreadsheet,
  type LucideIcon,
} from "lucide-react";
import { Role } from "@/lib/enums";
import { can, type Permission } from "@/lib/rbac";

export interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  /** If set, the item only renders when the current role has this permission. */
  requiredPermission?: Permission;
}

export const NAV_ITEMS: NavItem[] = [
  { label: "Dashboard", href: "/admin/dashboard", icon: LayoutDashboard },
  { label: "CMS / Website", href: "/admin/cms", icon: FileText, requiredPermission: "cms:manage" },
  { label: "Blog Posts", href: "/admin/blogs", icon: Newspaper, requiredPermission: "cms:manage" },
  { label: "Student Directory", href: "/admin/students", icon: Users, requiredPermission: "students:read" },
  { label: "Admissions", href: "/admin/admissions", icon: Inbox, requiredPermission: "admissions:manage" },
  { label: "Messages", href: "/admin/messages", icon: Mail, requiredPermission: "admissions:manage" },
  { label: "Staff Directory", href: "/admin/staff-directory", icon: Users, requiredPermission: "users:manage" },
  { label: "Classes", href: "/admin/classes", icon: ListChecks, requiredPermission: "timetable:manage" },
  { label: "Examinations", href: "/admin/examinations", icon: ListChecks, requiredPermission: "timetable:manage" },
  { label: "Marks Entry", href: "/admin/marks", icon: ClipboardList, requiredPermission: "marks:read" },
  { label: "Report Cards", href: "/admin/report-cards", icon: FileSpreadsheet, requiredPermission: "marks:read" },
  { label: "Timetable", href: "/admin/timetable", icon: CalendarClock, requiredPermission: "timetable:manage" },
  { label: "Notices", href: "/admin/notices", icon: Bell, requiredPermission: "notices:manage" },
  { label: "Certificates", href: "/admin/certificates", icon: Award, requiredPermission: "certificates:manage" },
  { label: "My Account", href: "/admin/account", icon: KeyRound }, // visible to everyone, own-account only
];

/** Filters the master nav list down to what a given role should see in the sidebar. */
export function getNavItemsForRole(role: Role): NavItem[] {
  return NAV_ITEMS.filter((item) => !item.requiredPermission || can(role, item.requiredPermission));
}