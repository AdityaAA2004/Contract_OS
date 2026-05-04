"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard, Users, FileText, GitBranch, Briefcase,
  CheckSquare, FileLock2, ShieldCheck, ScrollText, Settings, LogOut,
} from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { ThemeToggle } from "@/components/ui/theme-toggle";

interface NavItem {
  label: string;
  href: string;
  icon: React.ElementType;
  badge?: number;
}

const navItems: NavItem[] = [
  { label: "Dashboard",    href: "/dashboard",    icon: LayoutDashboard },
  { label: "Talent Pool",  href: "/talent",        icon: Users },
  { label: "Requisitions", href: "/requisitions",  icon: FileText },
  { label: "Workflows",    href: "/workflows",     icon: GitBranch },
  { label: "Assignments",  href: "/assignments",   icon: Briefcase },
  { label: "Approvals",    href: "/approvals",     icon: CheckSquare },
  { label: "Contracts",    href: "/contracts",     icon: FileLock2 },
  { label: "Compliance",   href: "/compliance",    icon: ShieldCheck },
  { label: "Audit Log",    href: "/audit",         icon: ScrollText },
  { label: "Settings",     href: "/settings",      icon: Settings },
];

interface AppSidebarProps {
  pendingApprovals?: number;
  user?: { name?: string | null; email?: string | null; image?: string | null };
}

export function AppSidebar({ pendingApprovals = 0, user }: AppSidebarProps) {
  const pathname = usePathname();

  function isActive(href: string) {
    if (href === "/dashboard") return pathname === "/dashboard";
    return pathname.startsWith(href);
  }

  return (
    // Sidebar is always dark zinc regardless of light/dark mode
    <aside className="w-[220px] shrink-0 bg-zinc-900 flex flex-col h-screen border-r border-zinc-800">
      {/* Logo */}
      <div className="px-4 pt-5 pb-4 border-b border-zinc-800 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="h-6 w-6 rounded bg-blue-500 flex items-center justify-center font-mono text-xs font-bold text-white shrink-0">
            C
          </div>
          <span className="text-sm font-semibold text-white">ContractOS</span>
        </div>
        <ThemeToggle />
      </div>

      {/* Nav */}
      <nav className="flex-1 px-2 py-3 space-y-0.5 overflow-y-auto">
        {navItems.map((item) => {
          const active = isActive(item.href);
          const count = item.label === "Approvals" ? pendingApprovals : 0;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-2.5 px-3 py-2 rounded-md text-xs font-medium transition-colors",
                active
                  ? "bg-zinc-700 text-white"
                  : "text-zinc-300 hover:text-white hover:bg-zinc-800"
              )}
            >
              <item.icon className="h-3.5 w-3.5 shrink-0" />
              <span className="flex-1 truncate">{item.label}</span>
              {count > 0 && (
                <span className="h-4 min-w-4 px-1 rounded-full bg-red-500 text-white text-2xs font-bold flex items-center justify-center">
                  {count > 99 ? "99+" : count}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      {/* User footer */}
      <div className="px-3 py-3 border-t border-zinc-800">
        <div className="flex items-center gap-2.5">
          <div className="h-7 w-7 rounded-full bg-zinc-700 flex items-center justify-center text-zinc-300 text-xs font-medium shrink-0">
            {user?.name?.[0]?.toUpperCase() ?? user?.email?.[0]?.toUpperCase() ?? "U"}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-medium text-zinc-200 truncate">{user?.name ?? "User"}</p>
            <p className="text-2xs text-zinc-500 truncate">{user?.email ?? ""}</p>
          </div>
          <Link
            href="/api/auth/logout"
            className="text-zinc-500 hover:text-zinc-200 transition-colors shrink-0"
            title="Sign out"
          >
            <LogOut className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </aside>
  );
}
