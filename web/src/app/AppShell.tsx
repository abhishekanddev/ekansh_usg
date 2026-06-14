import { type ReactNode } from "react";
import { NavLink } from "react-router-dom";
import {
  LayoutDashboard, FilePlus2, Files, Users, LayoutTemplate,
  Settings, Bell, Activity, LogOut,
} from "lucide-react";
import { useAuth } from "../lib/auth";

const NAV = [
  { group: "Clinical" },
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/reports/new", label: "New Report", icon: FilePlus2 },
  { to: "/reports", label: "Reports", icon: Files },
  { group: "Manage" },
  { to: "/patients", label: "Patients", icon: Users },
  { to: "/templates", label: "Templates", icon: LayoutTemplate },
  { to: "/admin", label: "Admin / Settings", icon: Settings },
] as const;

export function AppShell({ children }: { children: ReactNode }) {
  const { user, signOut } = useAuth();
  const initials = (user?.name || "U").split(" ").map((w) => w[0]).slice(0, 2).join("").toUpperCase();

  return (
    <div className="flex min-h-screen">
      {/* Sidebar */}
      <aside className="w-60 shrink-0 bg-white border-r border-[var(--color-border)] flex flex-col sticky top-0 h-screen">
        <div className="flex items-center gap-2.5 h-[60px] px-4 border-b border-[var(--color-border)]">
          <div className="grid place-items-center w-[30px] h-[30px] rounded-lg bg-[var(--color-primary-600)] text-white">
            <Activity size={18} />
          </div>
          <div className="leading-tight">
            <div className="font-bold text-[15px]">Ekansh USG</div>
            <div className="text-[11px] text-[var(--color-muted)]">Ultrasonography Reporting</div>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto p-2">
          {NAV.map((item, i) =>
            "group" in item ? (
              <div key={i} className="px-3 pt-3.5 pb-1.5 text-[10.5px] font-semibold uppercase tracking-wider text-[var(--color-faint)]">
                {item.group}
              </div>
            ) : (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === "/reports"}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2 rounded-md mb-0.5 font-medium text-sm ${
                    isActive
                      ? "bg-[var(--color-primary-50)] text-[var(--color-primary-700)]"
                      : "text-[var(--color-muted)] hover:bg-[var(--color-bg)] hover:text-[var(--color-ink)]"
                  }`
                }
              >
                <item.icon size={19} />
                <span className="flex-1">{item.label}</span>
              </NavLink>
            )
          )}
        </nav>

        <div className="border-t border-[var(--color-border)] px-3 py-2.5 flex items-center gap-2 text-[12px] text-[var(--color-muted)]">
          <span className="w-2 h-2 rounded-full bg-[var(--color-success)] ring-4 ring-green-100" />
          Connected · ekansh-hmis
        </div>
      </aside>

      {/* Main column */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-[60px] bg-white border-b border-[var(--color-border)] flex items-center gap-4 px-5 sticky top-0 z-20">
          <div className="flex-1" />
          <button className="relative w-9 h-9 grid place-items-center border border-[var(--color-border)] rounded-md text-[var(--color-muted)] hover:bg-[var(--color-bg)]">
            <Bell size={18} />
          </button>
          <div className="flex items-center gap-2 pl-1">
            <span className="w-8 h-8 grid place-items-center rounded-full bg-[var(--color-primary-600)] text-white text-xs font-semibold">{initials}</span>
            <span className="hidden md:block leading-tight">
              <span className="block font-semibold text-[13px]">{user?.name}</span>
              <span className="block text-[11px] text-[var(--color-muted)]">Radiology</span>
            </span>
            <button onClick={() => signOut()} title="Sign out" className="ml-1 w-9 h-9 grid place-items-center border border-[var(--color-border)] rounded-md text-[var(--color-muted)] hover:bg-[var(--color-bg)]">
              <LogOut size={16} />
            </button>
          </div>
        </header>

        <main className="flex-1 p-6">{children}</main>
      </div>
    </div>
  );
}
