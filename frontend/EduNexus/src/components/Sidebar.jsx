
import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";

import {
  LayoutDashboard,
  Users,
  CalendarCheck,
  Wallet,
  BookOpen,
  GraduationCap,
  CalendarDays,
  Workflow,
  PanelLeftClose,
  PanelLeftOpen,
  Menu,
  LogOut,
  ChevronRight,
  Building2,
  UserRound,
  Sparkles,
  X,
} from "lucide-react";

import ThemeToggle from "./ThemeToggle";

const adminNavigation = [
  {
    label: "WORKSPACE",
    items: [
      {
        name: "Overview",
        path: "/admin",
        icon: LayoutDashboard,
      },
    ],
  },
  {
    label: "ACADEMIC MANAGEMENT",
    items: [
      {
        name: "Students",
        path: "/admin#student-management",
        icon: Users,
        section: "student-management",
      },
      {
        name: "Attendance",
        path: "/attendance",
        icon: CalendarCheck,
      },
      {
        name: "Fees & Payments",
        path: "/fees",
        icon: Wallet,
      },
      {
        name: "Courses",
        path: "/courses",
        icon: BookOpen,
      },
      {
        name: "Faculty",
        path: "/faculty",
        icon: GraduationCap,
      },
      {
        name: "Timetable",
        path: "/timetables",
        icon: CalendarDays,
      },
    ],
  },
  {
    label: "CAMPUS INTELLIGENCE",
    items: [
      {
        name: "Campus Impact",
        path: "/impact",
        icon: Workflow,
        highlight: true,
      },
    ],
  },
];

const studentNavigation = [
  {
    label: "MY WORKSPACE",
    items: [
      {
        name: "Overview",
        path: "/student",
        icon: LayoutDashboard,
      },
      {
        name: "My Profile",
        path: "/student#profile",
        icon: UserRound,
        section: "profile",
      },
      {
        name: "My Tasks",
        path: "/student#tasks",
        icon: CalendarCheck,
        section: "tasks",
      },
    ],
  },
];

function Sidebar({ children, role: roleProp }) {
  const navigate = useNavigate();
  const location = useLocation();

  const role = roleProp || localStorage.getItem("role") || "student";
  const isAdmin = role === "admin";

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const navigation = isAdmin ? adminNavigation : studentNavigation;

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname, location.hash]);

  const handleLogout = () => {
    localStorage.clear();
    window.location.href = "/";
  };

  const isActive = (item) => {
    if (item.section) {
      return (
        location.pathname === item.path.split("#")[0] &&
        location.hash === `#${item.section}`
      );
    }

    return location.pathname === item.path && !location.hash;
  };

  const handleNavigation = (item) => {
    setMobileOpen(false);
    navigate(item.path);
  };

  const sidebarWidth = collapsed ? "w-[76px]" : "w-[250px]";

  const sidebar = (
    <aside
      className={`
        flex h-full flex-col
        ${sidebarWidth}
        overflow-hidden
        border-r border-white/[0.07]
        bg-[#111827]
        text-white
        shadow-[8px_0_30px_rgba(15,23,42,0.08)]
        transition-[width] duration-300 ease-in-out
      `}
    >
      {/* Brand */}
      <div
        className={`
          flex h-[76px] shrink-0 items-center
          border-b border-white/[0.08]
          ${collapsed ? "justify-center px-3" : "gap-3 px-5"}
        `}
      >
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-500 text-white shadow-lg shadow-indigo-950/40">
          <Building2 size={21} strokeWidth={2.2} />
        </div>

        {!collapsed && (
          <div className="min-w-0">
            <p className="text-[17px] font-bold tracking-tight text-white">
              EduNexus
            </p>
            <p className="mt-0.5 text-[9px] font-semibold uppercase tracking-[0.17em] text-slate-400">
              Campus Impact Engine
            </p>
          </div>
        )}
      </div>

      {/* Workspace identity */}
      {!collapsed && (
        <div className="mx-4 mt-5 rounded-xl border border-white/[0.07] bg-white/[0.04] p-3">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-indigo-500/15 text-indigo-300">
              {isAdmin ? (
                <Building2 size={17} />
              ) : (
                <GraduationCap size={19} />
              )}
            </div>

            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-white">
                {isAdmin ? "Administration" : "Student Portal"}
              </p>
              <p className="mt-1 truncate text-[10px] text-slate-400">
                {isAdmin
                  ? "Management workspace"
                  : "Personal workspace"}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Navigation */}
      <nav
        aria-label="Main navigation"
        className="custom-scrollbar flex-1 overflow-y-auto overflow-x-hidden px-3 py-6"
      >
        {navigation.map((group) => (
          <div key={group.label} className="mb-7 last:mb-0">
            {!collapsed && (
              <p className="mb-3 px-3 text-[9px] font-bold uppercase tracking-[0.16em] text-slate-500">
                {group.label}
              </p>
            )}

            {collapsed && (
              <div className="mx-auto mb-3 h-px w-8 bg-white/10" />
            )}

            <div className="space-y-1">
              {group.items.map((item) => {
                const Icon = item.icon;
                const active = isActive(item);

                return (
                  <button
                    key={item.name}
                    type="button"
                    onClick={() => handleNavigation(item)}
                    title={collapsed ? item.name : undefined}
                    aria-label={item.name}
                    aria-current={active ? "page" : undefined}
                    className={`
                      group relative flex w-full items-center
                      gap-3 rounded-xl px-3 py-[11px]
                      text-left text-[12.5px] font-medium
                      transition-all duration-200
                      ${
                        active
                          ? "bg-indigo-500/15 text-white shadow-sm shadow-black/10"
                          : item.highlight
                            ? "text-indigo-300 hover:bg-white/[0.06] hover:text-indigo-200"
                            : "text-slate-400 hover:bg-white/[0.06] hover:text-white"
                      }
                      ${collapsed ? "justify-center px-0" : ""}
                    `}
                  >
                    {active && (
                      <span className="absolute bottom-2 left-0 top-2 w-[3px] rounded-r-full bg-indigo-400" />
                    )}

                    <Icon
                      size={18}
                      strokeWidth={active ? 2.3 : 1.8}
                      className={`
                        shrink-0 transition-colors
                        ${
                          active
                            ? "text-indigo-300"
                            : "text-slate-500 group-hover:text-slate-200"
                        }
                      `}
                    />

                    {!collapsed && (
                      <>
                        <span className="min-w-0 flex-1 truncate">
                          {item.name}
                        </span>

                        {item.highlight && (
                          <Sparkles
                            size={14}
                            className="shrink-0 text-indigo-300"
                          />
                        )}

                        {active && (
                          <ChevronRight
                            size={14}
                            className="shrink-0 text-indigo-300"
                          />
                        )}
                      </>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Bottom controls */}
      <div className="shrink-0 border-t border-white/[0.08] p-3">
        {/* Appearance */}
        <div
          className={`
            mb-3 flex items-center
            ${collapsed ? "justify-center" : "justify-between px-2"}
          `}
        >
          {!collapsed && (
            <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
              Appearance
            </span>
          )}

          <div
            className={
              collapsed
                ? "[&>button>span:last-child]:hidden"
                : ""
            }
          >
            <ThemeToggle />
          </div>
        </div>

        {/* Logout */}
        <button
          type="button"
          onClick={handleLogout}
          title={collapsed ? "Sign out" : undefined}
          className={`
            flex w-full items-center gap-3 rounded-xl
            px-3 py-2.5 text-[12px] font-medium
            text-slate-400 transition-all duration-200
            hover:bg-red-500/10 hover:text-red-300
            ${collapsed ? "justify-center px-0" : ""}
          `}
        >
          <LogOut size={17} className="shrink-0" />
          {!collapsed && <span>Sign out</span>}
        </button>

        {/* Collapse */}
        <button
          type="button"
          onClick={() => setCollapsed((value) => !value)}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          title={collapsed ? "Expand sidebar" : undefined}
          className={`
            mt-2 hidden w-full items-center justify-center
            gap-2 rounded-xl py-2.5 text-[11px]
            font-medium text-slate-500
            transition-all duration-200
            hover:bg-white/[0.06] hover:text-white
            lg:flex
          `}
        >
          {collapsed ? (
            <PanelLeftOpen size={17} />
          ) : (
            <>
              <PanelLeftClose size={16} />
              <span>Collapse sidebar</span>
            </>
          )}
        </button>

        {!collapsed && (
          <p className="mt-4 text-center text-[9px] font-medium tracking-wide text-slate-600">
            EduNexus · Academic continuity
          </p>
        )}
      </div>
    </aside>
  );

  return (
    <div className="flex min-h-screen bg-[var(--page)] text-[var(--text)]">
      {/* Desktop sidebar */}
      <div className="fixed inset-y-0 left-0 z-40 hidden lg:block">
        {sidebar}
      </div>

      {/* Mobile backdrop */}
      {mobileOpen && (
        <button
          type="button"
          aria-label="Close navigation"
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 z-40 bg-slate-950/60 backdrop-blur-[2px] lg:hidden"
        />
      )}

      {/* Mobile sidebar */}
      <div
        className={`
          fixed inset-y-0 left-0 z-50
          transition-transform duration-300 ease-in-out
          lg:hidden
          ${mobileOpen ? "translate-x-0" : "-translate-x-full"}
        `}
      >
        {sidebar}
      </div>

      {/* Main workspace */}
      <div
        className={`
          flex min-h-screen min-w-0 flex-1 flex-col
          transition-[margin] duration-300 ease-in-out
          ${collapsed ? "lg:ml-[76px]" : "lg:ml-[250px]"}
        `}
      >
        {/* Mobile header */}
        <header className="sticky top-0 z-30 flex h-[66px] shrink-0 items-center justify-between border-b border-[var(--border)] bg-[var(--surface)]/95 px-4 backdrop-blur-xl lg:hidden">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation"
              aria-expanded={mobileOpen}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border)] text-[var(--text-secondary)] transition-colors hover:bg-[var(--surface-muted)]"
            >
              <Menu size={19} />
            </button>

            <div>
              <p className="text-sm font-bold tracking-tight">
                EduNexus
              </p>
              <p className="text-[10px] text-[var(--text-muted)]">
                {isAdmin ? "Administration" : "Student Portal"}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            aria-label="Sign out"
            className="flex h-9 w-9 items-center justify-center rounded-xl text-[var(--text-muted)] transition-colors hover:bg-red-500/10 hover:text-red-500"
          >
            <LogOut size={18} />
          </button>
        </header>

        {/* Page content */}
        <main className="min-w-0 flex-1">
          {children}
        </main>
      </div>
    </div>
  );
}

export default Sidebar;