"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Role } from "@/lib/enums";
import { useAuth } from "@/lib/client-auth";
import { getNavItemsForRole, type NavItem } from "@/lib/nav-config";
import { cn } from "@/lib/utils";
import { GraduationCap, LogOut, X } from "lucide-react";

const ROLE_LABEL: Record<Role, string> = {
  ADMIN_STAFF: "Admin",
};

function findActiveItem(pathname: string, items: NavItem[]): NavItem | null {
  let best: NavItem | null = null;
  for (const item of items) {
    const matches = pathname === item.href || pathname.startsWith(item.href + "/");
    if (!matches) continue;
    if (!best || item.href.length > best.href.length) {
      best = item;
    }
  }
  return best;
}

export function AdminSidebar({
  role,
  userName,
  academicYear,
  academicYears,
  onAcademicYearChange,
  mobileOpen = false,
  onMobileClose,
}: {
  role: Role;
  userName: string;
  academicYear: string;
  academicYears: string[];
  onAcademicYearChange: (year: string) => void;
  mobileOpen?: boolean;
  onMobileClose?: () => void;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { logout } = useAuth();

  const navItems = getNavItemsForRole(role);
  const activeItem = findActiveItem(pathname, navItems);

  const sidebarContent = (
    <aside className="flex h-full w-64 shrink-0 flex-col border-r border-border bg-primary text-primary-foreground">
      <div className="flex items-center justify-between border-b border-primary-foreground/10 px-5 py-5">
        <div className="flex items-center gap-2">
          <GraduationCap className="h-6 w-6 text-accent" />
          <span className="font-display text-base font-semibold">School ERP</span>
        </div>
        {onMobileClose && (
          <button
            type="button"
            onClick={onMobileClose}
            aria-label="Close navigation"
            className="rounded-md p-1 text-primary-foreground/70 hover:bg-primary-foreground/10 hover:text-primary-foreground lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      <div className="border-b border-primary-foreground/10 px-4 py-3">
        <label htmlFor="academic-year" className="text-xs text-primary-foreground/60">
          Academic Year
        </label>
        <select
          id="academic-year"
          value={academicYear}
          onChange={(e) => onAcademicYearChange(e.target.value)}
          className="mt-1 h-9 w-full rounded-md border border-primary-foreground/20 bg-primary px-2 text-sm text-primary-foreground"
        >
          {academicYears.map((y) => (
            <option key={y} value={y}>
              {y}
            </option>
          ))}
        </select>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        {navItems.map((item) => {
          const isActive = item.href === activeItem?.href;
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onMobileClose}
              className={cn(
                "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
                isActive
                  ? "bg-accent text-accent-foreground"
                  : "text-primary-foreground/80 hover:bg-primary-foreground/10 hover:text-primary-foreground"
              )}
            >
              <Icon className="h-4 w-4 shrink-0" />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-primary-foreground/10 px-4 py-4">
        <p className="truncate text-sm font-medium">{userName}</p>
        <p className="text-xs text-primary-foreground/60">{ROLE_LABEL[role]}</p>
        <button
          onClick={() => {
            onMobileClose?.();
            logout();
            router.push("/login");
          }}
          className="mt-3 flex items-center gap-2 text-xs text-primary-foreground/70 hover:text-accent"
        >
          <LogOut className="h-3.5 w-3.5" /> Sign out
        </button>
      </div>
    </aside>
  );

  return (
    <>
      <div className="hidden lg:flex lg:h-screen lg:shrink-0">{sidebarContent}</div>

      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 flex lg:hidden"
          role="dialog"
          aria-modal="true"
        >
          <div
            className="fixed inset-0 bg-black/50"
            onClick={onMobileClose}
            aria-hidden="true"
          />
          <div className="relative z-10 h-full">{sidebarContent}</div>
        </div>
      )}
    </>
  );
}
