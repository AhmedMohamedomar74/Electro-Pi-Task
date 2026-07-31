import Link from "next/link";
import { Icon, type IconName } from "./Icon";
import Avatar from "./Avatar";
import RoleBadge from "./RoleBadge";
import type { Role, User } from "@/types/api";

interface SidebarProps {
  role: Role;
  currentPath: string;
  user: User | null;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onLogout: () => void;
}

interface NavItem {
  href: string;
  label: string;
  icon: IconName;
}

const BASE_NAV_ITEMS: NavItem[] = [
  { href: "/projects", label: "Projects", icon: "box" },
  { href: "/my-tasks", label: "My Tasks", icon: "listChecks" },
];

function isActive(currentPath: string, href: string) {
  return currentPath === href || currentPath.startsWith(`${href}/`);
}

interface SidebarContentProps {
  role: Role;
  currentPath: string;
  user: User | null;
  onLogout: () => void;
}

function SidebarContent({ role, currentPath, user, onLogout }: SidebarContentProps) {
  const navItems: NavItem[] =
    role === "ADMIN"
      ? [...BASE_NAV_ITEMS, { href: "/users", label: "Users", icon: "users" }]
      : BASE_NAV_ITEMS;

  return (
    <>
      <div className="px-6 py-8">
        <Link href="/projects" className="inline-flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-white">
            <Icon name="box" className="h-4 w-4" />
          </span>
          <span className="text-xl font-bold tracking-tight text-primary">TaskBoard</span>
        </Link>
      </div>

      <nav className="flex flex-1 flex-col gap-1 px-4">
        {navItems.map((item) => {
          const active = isActive(currentPath, item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-semibold transition-colors ${
                active
                  ? "bg-background text-primary"
                  : "text-on-surface-variant hover:bg-surface-low hover:text-on-surface"
              }`}
            >
              <Icon name={item.icon} className="h-5 w-5" />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-outline-variant/50 p-4">
        <div className="flex items-center justify-between gap-2 rounded-xl bg-surface-low/60 p-2">
          <div className="flex min-w-0 items-center gap-3">
            <Avatar name={user?.name ?? "User"} />
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="truncate text-sm font-semibold text-on-surface">
                  {user?.name ?? "User"}
                </span>
                {user && <RoleBadge role={user.role} />}
              </div>
              <span className="block truncate text-xs text-outline">{user?.email ?? ""}</span>
            </div>
          </div>
          <button
            type="button"
            onClick={onLogout}
            className="shrink-0 rounded-lg p-2 text-outline transition-colors hover:text-destructive"
            aria-label="Log out"
          >
            <Icon name="logout" className="h-5 w-5" />
          </button>
        </div>
      </div>
    </>
  );
}

export default function Sidebar({
  role,
  currentPath,
  user,
  mobileOpen,
  onCloseMobile,
  onLogout,
}: SidebarProps) {
  return (
    <>
      <aside className="sticky top-0 hidden h-full w-[240px] shrink-0 flex-col border-r border-outline-variant bg-surface lg:flex">
        <SidebarContent role={role} currentPath={currentPath} user={user} onLogout={onLogout} />
      </aside>

      <div
        className={`fixed inset-0 z-50 lg:hidden ${mobileOpen ? "" : "pointer-events-none"}`}
        aria-hidden={!mobileOpen}
      >
        <div
          className={`absolute inset-0 bg-foreground/40 transition-opacity duration-200 ${
            mobileOpen ? "opacity-100" : "opacity-0"
          }`}
          onClick={onCloseMobile}
        />
        <aside
          className={`absolute inset-y-0 left-0 flex w-[260px] flex-col border-r border-outline-variant bg-surface shadow-xl transition-transform duration-200 ${
            mobileOpen ? "translate-x-0" : "-translate-x-full"
          }`}
        >
          <SidebarContent
            role={role}
            currentPath={currentPath}
            user={user}
            onLogout={onLogout}
          />
        </aside>
      </div>
    </>
  );
}
