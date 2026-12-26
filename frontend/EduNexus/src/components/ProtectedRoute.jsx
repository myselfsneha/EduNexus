
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import {
  ShieldAlert,
  LockKeyhole,
  ArrowRight,
  Building2,
  LayoutDashboard,
} from "lucide-react";
import { useTheme } from "../context/ThemeContext";

function AccessDenied({ requiredRole, darkMode }) {
  const navigate = useNavigate();

  const theme = {
    heading: darkMode ? "text-slate-100" : "text-slate-900",
    muted: darkMode ? "text-slate-400" : "text-slate-500",
    panel: darkMode
      ? "border-slate-800 bg-slate-900"
      : "border-slate-200 bg-white",
    soft: darkMode
      ? "border-slate-700 bg-slate-800/70"
      : "border-slate-200 bg-slate-50",
  };

  const roleLabel = requiredRole
    ? requiredRole.charAt(0).toUpperCase() + requiredRole.slice(1)
    : null;

  return (
    <main
      className={`relative flex min-h-screen items-center justify-center overflow-hidden px-4 py-12 ${
        darkMode
          ? "bg-slate-950 text-white"
          : "bg-slate-50 text-slate-900"
      }`}
      aria-labelledby="access-denied-title"
    >
      {/* Subtle background decoration */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-32 -top-32 h-80 w-80 rounded-full bg-indigo-500/[0.07] blur-3xl"
      />

      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-32 -right-32 h-80 w-80 rounded-full bg-teal-500/[0.06] blur-3xl"
      />

      <section
        className={`relative w-full max-w-md rounded-2xl border p-7 shadow-xl sm:p-9 ${theme.panel}`}
      >
        {/* Brand */}
        <div className="mb-9 flex items-center justify-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-md shadow-indigo-600/20">
            <Building2 size={21} strokeWidth={2.2} />
          </div>

          <div>
            <p className={`text-lg font-bold tracking-tight ${theme.heading}`}>
              EduNexus
            </p>
            <p className={`text-[10px] font-medium uppercase tracking-[0.15em] ${theme.muted}`}>
              Campus ecosystem
            </p>
          </div>
        </div>

        {/* Access icon */}
        <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-2xl border border-rose-500/15 bg-rose-500/10 text-rose-500">
          <ShieldAlert size={36} strokeWidth={1.6} />
        </div>

        <div className="text-center">
          <span className="inline-flex items-center gap-2 rounded-full bg-rose-500/10 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-rose-500">
            <LockKeyhole size={12} />
            Restricted access
          </span>

          <h1
            id="access-denied-title"
            className={`mt-4 text-3xl font-bold tracking-tight ${theme.heading}`}
          >
            Access denied
          </h1>

          <p className={`mx-auto mt-3 max-w-sm text-sm leading-6 ${theme.muted}`}>
            Your account does not have permission to access this area.
            You can return to your dashboard without signing out.
          </p>
        </div>

        {/* Required role */}
        {roleLabel && (
          <div className={`mt-6 flex items-center justify-between gap-3 rounded-xl border px-4 py-3 ${theme.soft}`}>
            <span className={`text-xs font-medium ${theme.muted}`}>
              Required permission
            </span>

            <span className="rounded-lg bg-indigo-500/10 px-3 py-1.5 text-xs font-semibold text-indigo-500">
              {roleLabel}
            </span>
          </div>
        )}

        {/* Dashboard navigation */}
        <button
          type="button"
          onClick={() => navigate("/")}
          className="mt-7 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2"
        >
          <LayoutDashboard size={17} />
          Return to Dashboard
          <ArrowRight size={16} />
        </button>

        <p className={`mt-7 text-center text-[10px] font-medium tracking-[0.15em] ${theme.muted}`}>
          EDUNEXUS · ACADEMIC CONTINUITY
        </p>
      </section>
    </main>
  );
}

function ProtectedRoute({ children, allowedRole }) {
  const location = useLocation();
  const { darkMode } = useTheme();

  const token = localStorage.getItem("token");
  const role = localStorage.getItem("role");

  // Authentication check
  if (!token) {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: location }}
      />
    );
  }

  // Authorization check
  if (allowedRole && role !== allowedRole) {
    return (
      <AccessDenied
        requiredRole={allowedRole}
        darkMode={darkMode}
      />
    );
  }

  return children;
}

export default ProtectedRoute;