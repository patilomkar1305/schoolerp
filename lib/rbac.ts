import { Role } from "@/lib/enums";

/**
 * Central permission matrix.
 * Only the ADMIN_STAFF role ("Admin") is active in the application;
 * all other DB enum roles have no permissions or route access.
 */

export type Permission =
  | "cms:manage"
  | "students:read"
  | "students:write"
  | "admissions:manage"
  | "marks:read"
  | "marks:write"
  | "notices:manage"
  | "certificates:manage"
  | "timetable:manage"
  | "users:manage"; // create/deactivate staff login accounts

const PERMISSIONS: Record<Role, Permission[]> = {
  ADMIN_STAFF: [
    "cms:manage",
    "students:read",
    "students:write",
    "admissions:manage",
    "marks:read",
    "marks:write",
    "notices:manage",
    "certificates:manage",
    "timetable:manage",
    "users:manage",
  ],
  PRINCIPAL: [],
  TEACHING_STAFF: [],
  NON_TEACHING_STAFF: [],
};

export function can(role: Role, permission: Permission): boolean {
  return PERMISSIONS[role]?.includes(permission) ?? false;
}

export function assertPermission(role: Role, permission: Permission): void {
  if (!can(role, permission)) {
    throw new Error(
      `Forbidden: role "${role}" does not have permission "${permission}"`
    );
  }
}

/** Routes each role is allowed to enter, checked by middleware.ts */
export const ROLE_ROUTE_PREFIXES: Record<Role, string[]> = {
  ADMIN_STAFF: ["/admin"],
  PRINCIPAL: [],
  TEACHING_STAFF: [],
  NON_TEACHING_STAFF: [],
};

export function isRouteAllowedForRole(role: Role, pathname: string): boolean {
  const prefixes = ROLE_ROUTE_PREFIXES[role] ?? [];
  return prefixes.some((prefix) => pathname.startsWith(prefix));
}

/** Default landing page per role after login */
export const ROLE_HOME: Record<Role, string> = {
  ADMIN_STAFF: "/admin/dashboard",
  PRINCIPAL: "/login",
  TEACHING_STAFF: "/login",
  NON_TEACHING_STAFF: "/login",
};