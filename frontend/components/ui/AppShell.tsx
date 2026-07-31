"use client";

import { useEffect, useState, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth";
import Sidebar from "./Sidebar";
import Topbar from "./Topbar";
import { ActionSlotProvider } from "./action-slot";

const TITLES = [
  { prefix: "/projects", title: "Projects" },
  { prefix: "/my-tasks", title: "My Tasks" },
  { prefix: "/users", title: "Users" },
];

export default function AppShell({ children }: { children: ReactNode }) {
  const { initialized, session, user, logout, refreshUser } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    if (initialized && !session) {
      router.replace("/login");
    }
  }, [initialized, session, router]);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (initialized && session && !user) {
      void refreshUser();
    }
  }, [initialized, session, user, refreshUser]);

  if (!initialized) {
    return <div className="h-full bg-background" />;
  }
  if (!session) {
    return null;
  }

  const title =
    TITLES.find((t) => pathname === t.prefix || pathname.startsWith(`${t.prefix}/`))?.title ??
    "TaskBoard";

  return (
    <div className="flex h-full overflow-hidden bg-background text-foreground">
      <Sidebar
        role={user?.role ?? "MEMBER"}
        currentPath={pathname}
        user={user}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
        onLogout={() => void logout()}
      />
      <div className="flex min-w-0 flex-1 flex-col">
        <ActionSlotProvider>
          <Topbar title={title} onMenuClick={() => setMobileOpen(true)} />
          <main className="flex-1 overflow-y-auto">{children}</main>
        </ActionSlotProvider>
      </div>
    </div>
  );
}
