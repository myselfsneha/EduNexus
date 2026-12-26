
import { lazy, Suspense, useEffect } from "react";
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  useNavigate,
} from "react-router-dom";

import ProtectedRoute from "./components/ProtectedRoute";
import Sidebar from "./components/Sidebar";

// Lazy-loaded pages
const Login = lazy(() => import("./pages/Login"));
const Signup = lazy(() => import("./pages/Signup"));
const AdminDashboard = lazy(() => import("./pages/AdminDashboard"));
const StudentDashboard = lazy(() => import("./pages/StudentDashboard"));
const Attendance = lazy(() => import("./pages/Attendance"));
const Fees = lazy(() => import("./pages/Fees"));
const Courses = lazy(() => import("./pages/Courses"));
const Faculty = lazy(() => import("./pages/Faculty"));
const Timetable = lazy(() => import("./pages/Timetable"));
const CampusImpact = lazy(() => import("./pages/CampusImpact"));

function PageLoader() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[var(--page)] text-[var(--text)]">
      <div className="flex flex-col items-center gap-3">
        <div className="h-9 w-9 animate-spin rounded-full border-4 border-indigo-100 border-t-indigo-600" />
        <p className="text-sm font-medium text-[var(--text-muted)]">
          Loading EduNexus...
        </p>
      </div>
    </main>
  );
}

function NotFound() {
  const navigate = useNavigate();

  return (
    <main className="flex min-h-screen items-center justify-center bg-[var(--page)] px-6 py-12 text-[var(--text)]">
      <section className="w-full max-w-md text-center">
        <div className="mx-auto mb-7 flex h-16 w-16 items-center justify-center rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-sm">
          <span className="text-2xl font-extrabold tracking-tight text-indigo-600 dark:text-indigo-400">
            E
          </span>
        </div>

        <p className="text-7xl font-extrabold tracking-tighter text-indigo-600 dark:text-indigo-400">
          404
        </p>

        <h1 className="mt-5 text-2xl font-bold tracking-tight">
          Page not found
        </h1>

        <p className="mx-auto mt-3 max-w-sm text-sm leading-6 text-[var(--text-muted)]">
          This page may have been moved, removed, or the address may be
          incorrect.
        </p>

        <button
          type="button"
          onClick={() => navigate("/")}
          className="mt-8 inline-flex items-center justify-center rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 focus:outline-none focus:ring-4 focus:ring-indigo-500/20"
        >
          Back to home
        </button>

        <p className="mt-8 text-xs font-medium text-[var(--text-muted)]">
          EduNexus · Campus Coordination Platform
        </p>
      </section>
    </main>
  );
}

function HomeRedirect() {
  const token = localStorage.getItem("token");
  const role = localStorage.getItem("role");

  if (token && role === "admin") {
    return <Navigate to="/admin" replace />;
  }

  if (token && role === "student") {
    return <Navigate to="/student" replace />;
  }

  return <Navigate to="/login" replace />;
}

function AdminPage({ children }) {
  return (
    <ProtectedRoute allowedRole="admin">
      <Sidebar role="admin">
        {children}
      </Sidebar>
    </ProtectedRoute>
  );
}

function AppRoutes() {
  useEffect(() => {
    document.title = "EduNexus | Campus Coordination Platform";
  }, []);

  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>
        {/* Home and authentication */}
        <Route path="/" element={<HomeRedirect />} />
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />

        {/* Admin dashboard */}
        <Route
          path="/admin"
          element={
            <ProtectedRoute allowedRole="admin">
              <AdminDashboard />
            </ProtectedRoute>
          }
        />

        {/* Student dashboard */}
        <Route
          path="/student"
          element={
            <ProtectedRoute allowedRole="student">
              <StudentDashboard />
            </ProtectedRoute>
          }
        />

        {/* Admin management pages */}
        <Route
          path="/attendance"
          element={
            <AdminPage>
              <Attendance />
            </AdminPage>
          }
        />

        <Route
          path="/fees"
          element={
            <AdminPage>
              <Fees />
            </AdminPage>
          }
        />

        <Route
          path="/courses"
          element={
            <AdminPage>
              <Courses />
            </AdminPage>
          }
        />

        <Route
          path="/faculty"
          element={
            <AdminPage>
              <Faculty />
            </AdminPage>
          }
        />

        <Route
          path="/timetables"
          element={
            <AdminPage>
              <Timetable />
            </AdminPage>
          }
        />

        {/* Campus Impact Engine */}
        <Route
          path="/impact"
          element={
            <AdminPage>
              <CampusImpact />
            </AdminPage>
          }
        />

        {/* Fallback */}
        <Route path="*" element={<NotFound />} />
      </Routes>
    </Suspense>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  );
}