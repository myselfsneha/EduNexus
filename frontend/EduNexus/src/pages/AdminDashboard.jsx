
import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  Users,
  GraduationCap,
  CalendarCheck,
  Wallet,
  BookOpen,
  ArrowUpRight,
  Plus,
  CheckCircle2,
  Circle,
  Trash2,
  Clock3,
  Zap,
  ClipboardList,
  Building2,
  Sparkles,
  ArrowRight,
  RefreshCw,
  Activity,
  IndianRupee,
  AlertCircle,
  CalendarDays,
} from "lucide-react";

import API from "../api";
import AddStudent from "./AddStudent";
import StudentList from "./StudentList";
import StudentChart from "../components/StudentChart";
import Sidebar from "../components/Sidebar";

const TASK_STORAGE_KEY = "adminTasks";

function readSavedTasks() {
  try {
    const saved = JSON.parse(
      localStorage.getItem(TASK_STORAGE_KEY) || "[]"
    );

    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

function formatCurrency(value) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number(value) || 0);
}

function formatDate(value) {
  if (!value) return "Date unavailable";

  const parts = String(value).slice(0, 10).split("-");

  if (parts.length !== 3) return String(value);

  const [year, month, day] = parts;
  return `${day}/${month}/${year}`;
}

function getDateValue(value) {
  if (!value) return 0;

  const timestamp = new Date(value).getTime();
  return Number.isFinite(timestamp) ? timestamp : 0;
}

function getStudentName(students, studentId) {
  const student = students.find(
    (item) => String(item.id) === String(studentId)
  );

  return student?.name || `Student #${studentId ?? "—"}`;
}

function AdminDashboard() {
  const navigate = useNavigate();

  const [students, setStudents] = useState([]);
  const [attendance, setAttendance] = useState([]);
  const [fees, setFees] = useState([]);
  const [courses, setCourses] = useState([]);

  const [editingStudent, setEditingStudent] = useState(null);

  const [tasks, setTasks] = useState(readSavedTasks);
  const [newTask, setNewTask] = useState("");

  const [studentsLoading, setStudentsLoading] = useState(true);
  const [dashboardLoading, setDashboardLoading] = useState(true);

  const [studentsError, setStudentsError] = useState(false);
  const [dashboardError, setDashboardError] = useState(false);

  // --------------------------------------------------
  // DATA FETCHING
  // --------------------------------------------------

  const fetchStudents = useCallback(async () => {
    setStudentsLoading(true);
    setStudentsError(false);

    try {
      const response = await API.get("/students");

      setStudents(
        Array.isArray(response.data?.data)
          ? response.data.data
          : []
      );
    } catch (error) {
      console.error("Unable to fetch students:", error);
      setStudentsError(true);
    } finally {
      setStudentsLoading(false);
    }
  }, []);

  const fetchDashboardData = useCallback(async () => {
    setDashboardLoading(true);
    setDashboardError(false);

    try {
      const [
        attendanceResponse,
        feeResponse,
        courseResponse,
      ] = await Promise.all([
        API.get("/attendance"),
        API.get("/fees"),
        API.get("/courses"),
      ]);

      setAttendance(
        Array.isArray(attendanceResponse.data?.data)
          ? attendanceResponse.data.data
          : []
      );

      setFees(
        Array.isArray(feeResponse.data?.data)
          ? feeResponse.data.data
          : []
      );

      setCourses(
        Array.isArray(courseResponse.data?.data)
          ? courseResponse.data.data
          : []
      );
    } catch (error) {
      console.error("Unable to fetch dashboard data:", error);
      setDashboardError(true);
    } finally {
      setDashboardLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchStudents();
    fetchDashboardData();
  }, [fetchStudents, fetchDashboardData]);

  const handleRefresh = () => {
    fetchStudents();
    fetchDashboardData();
  };

  // --------------------------------------------------
  // TASK MANAGEMENT
  // --------------------------------------------------

  const saveTasks = useCallback((updatedTasks) => {
    setTasks(updatedTasks);

    try {
      localStorage.setItem(
        TASK_STORAGE_KEY,
        JSON.stringify(updatedTasks)
      );
    } catch (error) {
      console.error("Unable to save admin tasks:", error);
    }
  }, []);

  const addTask = () => {
    const text = newTask.trim();
    if (!text) return;

    const task = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      text,
      completed: false,
    };

    saveTasks([...tasks, task]);
    setNewTask("");
  };

  const toggleTask = (id) => {
    saveTasks(
      tasks.map((task) =>
        task.id === id
          ? { ...task, completed: !task.completed }
          : task
      )
    );
  };

  const deleteTask = (id) => {
    saveTasks(tasks.filter((task) => task.id !== id));
  };

  const completedTasks = tasks.filter(
    (task) => task.completed
  ).length;

  const pendingTasks = tasks.length - completedTasks;

  // --------------------------------------------------
  // DASHBOARD METRICS
  // --------------------------------------------------

  const studentCount = students.length;
  const courseCount = courses.length;

  const presentCount = attendance.filter(
    (record) =>
      String(record.status).toLowerCase() === "present"
  ).length;

  const absentCount = attendance.filter(
    (record) =>
      String(record.status).toLowerCase() === "absent"
  ).length;

  const attendanceRate =
    attendance.length > 0
      ? Math.round((presentCount / attendance.length) * 100)
      : null;

  const paidFees = fees.filter(
    (fee) => String(fee.status).toLowerCase() === "paid"
  );

  const pendingFees = fees.filter(
    (fee) => String(fee.status).toLowerCase() === "pending"
  );

  const totalCollected = paidFees.reduce(
    (total, fee) => total + (Number(fee.amount) || 0),
    0
  );

  const totalPending = pendingFees.reduce(
    (total, fee) => total + (Number(fee.amount) || 0),
    0
  );

  const firstYearStudents = useMemo(
    () =>
      students.filter((student) => {
        const year = String(student.year || "")
          .trim()
          .toLowerCase();

        return [
          "1",
          "1st",
          "first",
          "first year",
          "1st year",
        ].includes(year);
      }).length,
    [students]
  );

  const topCourse = useMemo(() => {
    const counts = {};

    students.forEach((student) => {
      const course = student.course?.trim();

      if (course) {
        counts[course] = (counts[course] || 0) + 1;
      }
    });

    return (
      Object.entries(counts).sort((a, b) => b[1] - a[1])[0]?.[0] ||
      "Not available"
    );
  }, [students]);

  // --------------------------------------------------
  // RECENT ACTIVITY
  // --------------------------------------------------

  const recentActivity = useMemo(() => {
    const attendanceActivity = attendance.map((record, index) => ({
      id: `attendance-${record.id ?? index}`,
      title: "Attendance recorded",
      description: `${getStudentName(students, record.student_id)} · ${
        record.status || "Status unavailable"
      }`,
      date: record.date,
      timestamp: getDateValue(record.date),
      icon: CalendarCheck,
      color: "text-indigo-600 dark:text-indigo-400",
      iconBg: "bg-indigo-50 dark:bg-indigo-400/10",
    }));

    const feeActivity = fees.map((record, index) => ({
      id: `fee-${record.id ?? index}`,
      title: "Fee record updated",
      description: `${getStudentName(students, record.student_id)} · ${
        record.status || "Status unavailable"
      } · ${formatCurrency(record.amount)}`,
      date: record.payment_date,
      timestamp: getDateValue(record.payment_date),
      icon: Wallet,
      color: "text-emerald-600 dark:text-emerald-400",
      iconBg: "bg-emerald-50 dark:bg-emerald-400/10",
    }));

    return [...attendanceActivity, ...feeActivity]
      .sort((a, b) => b.timestamp - a.timestamp)
      .slice(0, 6);
  }, [attendance, fees, students]);

  // --------------------------------------------------
  // DASHBOARD CARDS
  // --------------------------------------------------

  const stats = [
    {
      label: "Total students",
      value: studentCount,
      description: "Registered learners",
      icon: Users,
      color: "text-indigo-600 dark:text-indigo-400",
      iconBg: "bg-indigo-50 dark:bg-indigo-400/10",
    },
    {
      label: "Active courses",
      value: courseCount,
      description: "Available course records",
      icon: GraduationCap,
      color: "text-teal-600 dark:text-teal-400",
      iconBg: "bg-teal-50 dark:bg-teal-400/10",
    },
    {
      label: "Attendance rate",
      value: attendanceRate === null ? "—" : `${attendanceRate}%`,
      description:
        attendance.length > 0
          ? `${presentCount} present entries`
          : "No attendance records yet",
      icon: CalendarCheck,
      color: "text-blue-600 dark:text-blue-400",
      iconBg: "bg-blue-50 dark:bg-blue-400/10",
    },
    {
      label: "Fee collection",
      value: formatCurrency(totalCollected),
      description: `${paidFees.length} paid records`,
      icon: IndianRupee,
      color: "text-emerald-600 dark:text-emerald-400",
      iconBg: "bg-emerald-50 dark:bg-emerald-400/10",
      compact: true,
    },
  ];

  // Campus Impact Engine is deliberately excluded.
  // Its only dashboard appearance is the Signature Capability section.
  const quickLinks = [
    {
      title: "Attendance",
      description: "Monitor student attendance records.",
      icon: CalendarCheck,
      count: attendance.length,
      unit: "records",
      path: "/attendance",
      color: "text-indigo-600 dark:text-indigo-400",
      iconBg: "bg-indigo-50 dark:bg-indigo-400/10",
    },
    {
      title: "Fees & payments",
      description: "Review collected and outstanding fees.",
      icon: Wallet,
      count: fees.length,
      unit: "records",
      path: "/fees",
      color: "text-emerald-600 dark:text-emerald-400",
      iconBg: "bg-emerald-50 dark:bg-emerald-400/10",
    },
    {
      title: "Course catalog",
      description: "Explore available academic courses.",
      icon: BookOpen,
      count: courseCount,
      unit: "courses",
      path: "/courses",
      color: "text-violet-600 dark:text-violet-400",
      iconBg: "bg-violet-50 dark:bg-violet-400/10",
    },
    {
      title: "Faculty management",
      description: "Manage faculty profiles and departments.",
      icon: Users,
      count: "Open",
      unit: "directory",
      path: "/faculty",
      color: "text-sky-600 dark:text-sky-400",
      iconBg: "bg-sky-50 dark:bg-sky-400/10",
    },
    {
      title: "Timetable management",
      description: "Review class schedules and time slots.",
      icon: CalendarDays,
      count: "Open",
      unit: "schedule",
      path: "/timetables",
      color: "text-orange-600 dark:text-orange-400",
      iconBg: "bg-orange-50 dark:bg-orange-400/10",
    },
  ];

  const healthItems = [
    {
      label: "Student records",
      detail: studentsLoading
        ? "Loading records..."
        : `${studentCount} registered students`,
      icon: Users,
      value: studentsLoading ? "—" : "Available",
      color: "text-indigo-600 dark:text-indigo-400",
      iconBg: "bg-indigo-50 dark:bg-indigo-400/10",
    },
    {
      label: "Attendance tracking",
      detail:
        attendance.length > 0
          ? `${presentCount} present · ${absentCount} absent entries`
          : "No attendance entries recorded",
      icon: CalendarCheck,
      value:
        attendanceRate === null ? "No data" : `${attendanceRate}%`,
      color: "text-blue-600 dark:text-blue-400",
      iconBg: "bg-blue-50 dark:bg-blue-400/10",
    },
    {
      label: "Fee management",
      detail: `${pendingFees.length} pending payment records`,
      icon: Wallet,
      value: formatCurrency(totalPending),
      color: "text-amber-600 dark:text-amber-400",
      iconBg: "bg-amber-50 dark:bg-amber-400/10",
    },
    {
      label: "Course catalog",
      detail: `${courseCount} available course records`,
      icon: BookOpen,
      value: dashboardLoading ? "—" : "Available",
      color: "text-teal-600 dark:text-teal-400",
      iconBg: "bg-teal-50 dark:bg-teal-400/10",
    },
  ];

  const scrollToSection = (id) => {
    document.getElementById(id)?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  };

  // --------------------------------------------------
  // RENDER
  // --------------------------------------------------

  return (
    <Sidebar role="admin">
      <div className="min-h-screen bg-[var(--page)]">
        <div className="mx-auto w-full max-w-[1600px] space-y-8 px-4 py-6 sm:px-6 sm:py-8 lg:px-9">

          {/* PAGE HEADER */}
          <header className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
            <div>
              <div className="mb-2 flex items-center gap-2 text-xs font-medium text-[var(--text-muted)]">
                <Building2 size={14} />
                <span>Administration</span>
                <span>/</span>
                <span className="font-semibold text-[var(--brand)]">
                  Overview
                </span>
              </div>

              <h1 className="text-2xl font-bold tracking-tight text-[var(--text)] sm:text-3xl">
                Admin overview
              </h1>

              <p className="mt-2 max-w-2xl text-sm leading-6 text-[var(--text-muted)]">
                Your central workspace for student records,
                academic operations, and campus coordination.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleRefresh}
                disabled={studentsLoading || dashboardLoading}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3 text-sm font-semibold text-[var(--text-secondary)] shadow-[var(--shadow-sm)] transition hover:border-[var(--brand)] hover:text-[var(--brand)] disabled:cursor-not-allowed disabled:opacity-50"
              >
                <RefreshCw
                  size={16}
                  className={
                    studentsLoading || dashboardLoading
                      ? "animate-spin"
                      : ""
                  }
                />
                Refresh
              </button>

              <button
                type="button"
                onClick={() => scrollToSection("student-management")}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--brand)] px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[var(--brand-hover)]"
              >
                <Plus size={17} />
                Add student
                <ArrowUpRight size={15} />
              </button>
            </div>
          </header>

          {/* ERROR NOTICE */}
          {(studentsError || dashboardError) && (
            <div
              role="alert"
              className="flex flex-col gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800 dark:border-amber-400/20 dark:bg-amber-400/10 dark:text-amber-300 sm:flex-row sm:items-center sm:justify-between"
            >
              <p>
                Some dashboard information could not be loaded.
                Other available sections remain accessible.
              </p>

              <button
                type="button"
                onClick={handleRefresh}
                className="inline-flex shrink-0 items-center gap-2 font-semibold hover:underline"
              >
                <RefreshCw size={14} />
                Try again
              </button>
            </div>
          )}

          {/* WELCOME PANEL — NO IMPACT ENGINE LINK HERE */}
          <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-[var(--shadow-sm)] sm:p-8">
            <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
              <div className="max-w-2xl">
                <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-1.5 text-[11px] font-semibold text-[var(--brand)]">
                  <Sparkles size={14} />
                  Campus coordination workspace
                </div>

                <h2 className="text-2xl font-bold leading-tight tracking-tight text-[var(--text)] sm:text-3xl">
                  Your campus,{" "}
                  <span className="text-[var(--brand)]">
                    in sync.
                  </span>
                </h2>

                <p className="mt-3 max-w-xl text-sm leading-6 text-[var(--text-muted)]">
                  Keep student information, academic records,
                  schedules, and campus coordination connected
                  in one place.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:min-w-[280px]">
                <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] p-4">
                  <p className="text-xs text-[var(--text-muted)]">
                    Students
                  </p>
                  <p className="mt-2 text-2xl font-bold text-[var(--text)]">
                    {studentsLoading ? "—" : studentCount}
                  </p>
                </div>

                <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] p-4">
                  <p className="text-xs text-[var(--text-muted)]">
                    Pending tasks
                  </p>
                  <p className="mt-2 text-2xl font-bold text-[var(--text)]">
                    {pendingTasks}
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-[var(--border)] pt-4 text-xs text-[var(--text-muted)]">
              <span className="inline-flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                Administration workspace
              </span>

              <span className="inline-flex items-center gap-2">
                <Users size={14} />
                {studentsLoading ? "Loading" : studentCount} student records
              </span>

              <span className="inline-flex items-center gap-2">
                <ClipboardList size={14} />
                {pendingTasks} tasks awaiting completion
              </span>
            </div>
          </section>

          {/* INSTITUTIONAL OVERVIEW */}
          <section>
            <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-[var(--brand)]">
                  At a glance
                </p>

                <h2 className="text-xl font-bold text-[var(--text)]">
                  Institutional overview
                </h2>
              </div>

              <span className="text-xs text-[var(--text-muted)]">
                Based on available records
              </span>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {stats.map((stat) => {
                const Icon = stat.icon;

                const loading =
                  stat.label === "Total students"
                    ? studentsLoading
                    : dashboardLoading;

                return (
                  <article
                    key={stat.label}
                    className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[var(--shadow-sm)] transition duration-200 hover:-translate-y-0.5 hover:border-indigo-300 hover:shadow-[var(--shadow-md)] dark:hover:border-indigo-400/30"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-[var(--text-muted)]">
                          {stat.label}
                        </p>

                        <p
                          className={`mt-3 break-words font-bold tracking-tight text-[var(--text)] ${
                            stat.compact
                              ? "text-xl sm:text-2xl"
                              : "text-3xl"
                          }`}
                        >
                          {loading ? "—" : stat.value}
                        </p>
                      </div>

                      <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${stat.iconBg} ${stat.color}`}>
                        <Icon size={20} />
                      </div>
                    </div>

                    <div className="mt-5 border-t border-[var(--border)] pt-3">
                      <p className="text-xs text-[var(--text-muted)]">
                        {stat.description}
                      </p>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>

          {/* CAMPUS HEALTH */}
          <section>
            <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-[var(--brand)]">
                  Operational visibility
                </p>

                <h2 className="text-xl font-bold text-[var(--text)]">
                  Campus health
                </h2>

                <p className="mt-1 text-sm text-[var(--text-muted)]">
                  A quick view of the records currently available across EduNexus.
                </p>
              </div>

              <span className="inline-flex items-center gap-2 text-xs text-[var(--text-muted)]">
                <Activity size={14} />
                Live from connected modules
              </span>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
              {healthItems.map((item) => {
                const Icon = item.icon;

                return (
                  <article
                    key={item.label}
                    className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-[var(--shadow-sm)]"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${item.iconBg} ${item.color}`}>
                        <Icon size={19} />
                      </div>

                      <span className={`max-w-[55%] truncate text-right text-sm font-bold ${item.color}`}>
                        {item.value}
                      </span>
                    </div>

                    <h3 className="mt-4 text-sm font-semibold text-[var(--text)]">
                      {item.label}
                    </h3>

                    <p className="mt-1 text-xs leading-5 text-[var(--text-muted)]">
                      {item.detail}
                    </p>
                  </article>
                );
              })}
            </div>

            {totalPending > 0 && (
              <div className="mt-3 flex flex-col gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 dark:border-amber-400/20 dark:bg-amber-400/10 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-2 text-amber-800 dark:text-amber-300">
                  <AlertCircle size={17} />
                  <p className="text-sm font-medium">
                    Outstanding fee records need review.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => navigate("/fees")}
                  className="inline-flex items-center gap-2 text-sm font-semibold text-amber-800 dark:text-amber-300"
                >
                  Review fees
                  <ArrowRight size={15} />
                </button>
              </div>
            )}
          </section>

          {/* THE ONLY CAMPUS IMPACT ENGINE SECTION */}
          <section className="overflow-hidden rounded-2xl border border-teal-200 bg-[var(--surface)] shadow-[var(--shadow-sm)] dark:border-teal-400/20">
            <div className="flex flex-col gap-5 p-5 sm:p-6 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex items-start gap-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700 dark:bg-teal-400/10 dark:text-teal-300">
                  <Zap size={23} />
                </div>

                <div>
                  <div className="mb-1 flex flex-wrap items-center gap-2">
                    <p className="text-xs font-semibold uppercase tracking-wider text-teal-600 dark:text-teal-400">
                      Signature capability
                    </p>

                    <span className="rounded-md bg-teal-50 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wide text-teal-700 dark:bg-teal-400/10 dark:text-teal-300">
                      Campus intelligence
                    </span>
                  </div>

                  <h2 className="text-lg font-bold text-[var(--text)]">
                    Campus Impact Engine
                  </h2>

                  <p className="mt-1 max-w-2xl text-sm leading-6 text-[var(--text-muted)]">
                    Coordinate faculty absence, identify affected classes,
                    and manage timetable disruptions from one workspace.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => navigate("/impact")}
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-teal-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-teal-700"
              >
                Open Impact Engine
                <ArrowUpRight size={16} />
              </button>
            </div>
          </section>

          {/* RECENT ACTIVITY AND ACADEMIC SCHEDULE */}
          <section className="grid grid-cols-1 gap-5 xl:grid-cols-[1.25fr_0.75fr]">
            <div className="min-w-0 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[var(--shadow-sm)] sm:p-6">
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-[var(--brand)]">
                    What's happening
                  </p>

                  <h2 className="text-lg font-bold text-[var(--text)]">
                    Recent campus activity
                  </h2>

                  <p className="mt-1 text-xs text-[var(--text-muted)]">
                    Latest attendance and fee records.
                  </p>
                </div>

                <span className="rounded-lg bg-[var(--surface-muted)] px-3 py-2 text-xs font-semibold text-[var(--text-secondary)]">
                  {recentActivity.length} activities
                </span>
              </div>

              {dashboardLoading ? (
                <div className="flex min-h-[220px] items-center justify-center">
                  <RefreshCw
                    size={22}
                    className="animate-spin text-[var(--brand)]"
                  />
                </div>
              ) : recentActivity.length === 0 ? (
                <div className="flex min-h-[220px] flex-col items-center justify-center rounded-xl border border-dashed border-[var(--border)] px-5 text-center">
                  <Activity size={25} className="text-[var(--text-muted)]" />

                  <p className="mt-3 text-sm font-semibold text-[var(--text)]">
                    No activity recorded yet
                  </p>

                  <p className="mt-1 max-w-sm text-xs leading-5 text-[var(--text-muted)]">
                    Attendance and fee updates will appear here as records are added.
                  </p>
                </div>
              ) : (
                <div className="space-y-1">
                  {recentActivity.map((item) => {
                    const Icon = item.icon;

                    return (
                      <div
                        key={item.id}
                        className="flex items-start gap-3 rounded-xl px-3 py-3 transition hover:bg-[var(--surface-muted)]"
                      >
                        <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${item.iconBg} ${item.color}`}>
                          <Icon size={18} />
                        </div>

                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-semibold text-[var(--text)]">
                            {item.title}
                          </p>

                          <p className="mt-1 break-words text-xs text-[var(--text-muted)]">
                            {item.description}
                          </p>
                        </div>

                        <span className="shrink-0 pt-1 text-[10px] text-[var(--text-muted)]">
                          {formatDate(item.date)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[var(--shadow-sm)] sm:p-6">
              <div className="mb-5 flex h-10 w-10 items-center justify-center rounded-xl bg-orange-50 text-orange-600 dark:bg-orange-400/10 dark:text-orange-400">
                <CalendarDays size={20} />
              </div>

              <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-[var(--brand)]">
                Academic planning
              </p>

              <h2 className="text-lg font-bold text-[var(--text)]">
                Academic schedule
              </h2>

              <p className="mt-2 text-sm leading-6 text-[var(--text-muted)]">
                Access timetable management to review class schedules,
                time slots, and academic coordination.
              </p>

              <div className="mt-5 rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] p-4">
                <p className="text-xs font-semibold text-[var(--text)]">
                  Schedule overview
                </p>

                <p className="mt-1 text-xs leading-5 text-[var(--text-muted)]">
                  Academic event summaries will appear here when a calendar
                  or events feed is connected.
                </p>
              </div>

              <button
                type="button"
                onClick={() => navigate("/timetables")}
                className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-[var(--brand)] transition hover:gap-3"
              >
                Open timetable
                <ArrowRight size={16} />
              </button>
            </div>
          </section>

          {/* ACADEMIC OPERATIONS */}
          <section>
            <div className="mb-5">
              <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-[var(--brand)]">
                Navigation
              </p>

              <h2 className="text-xl font-bold text-[var(--text)]">
                Academic operations
              </h2>

              <p className="mt-1 text-sm text-[var(--text-muted)]">
                Go directly to the tools used to manage your institution.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {quickLinks.map((link) => {
                const Icon = link.icon;

                const countValue =
                  dashboardLoading && typeof link.count === "number"
                    ? "—"
                    : link.count;

                return (
                  <button
                    key={link.title}
                    type="button"
                    onClick={() => navigate(link.path)}
                    className="group flex min-w-0 items-start gap-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 text-left shadow-[var(--shadow-sm)] transition duration-200 hover:-translate-y-0.5 hover:border-indigo-300 hover:shadow-[var(--shadow-md)] dark:hover:border-indigo-400/30"
                  >
                    <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${link.iconBg} ${link.color}`}>
                      <Icon size={20} />
                    </div>

                    <div className="min-w-0 flex-1">
                      <h3 className="font-semibold text-[var(--text)]">
                        {link.title}
                      </h3>

                      <p className="mt-1 text-xs leading-5 text-[var(--text-muted)]">
                        {link.description}
                      </p>

                      <p className="mt-3 text-xs text-[var(--text-muted)]">
                        <span className={`font-semibold ${link.color}`}>
                          {countValue}
                        </span>{" "}
                        {link.unit}
                      </p>
                    </div>

                    <ArrowUpRight
                      size={17}
                      className="shrink-0 text-[var(--text-muted)] transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[var(--brand)]"
                    />
                  </button>
                );
              })}
            </div>
          </section>

          {/* STUDENT MANAGEMENT */}
          <section
            id="student-management"
            className="scroll-mt-24"
          >
            <div className="mb-5">
              <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-[var(--brand)]">
                Learner records
              </p>

              <h2 className="text-xl font-bold text-[var(--text)]">
                Student management
              </h2>

              <p className="mt-1 text-sm text-[var(--text-muted)]">
                Create student records and maintain your student directory.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(290px,0.8fr)_minmax(0,1.7fr)]">
              <div className="min-w-0 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[var(--shadow-sm)] sm:p-6">
                <div className="mb-5 flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-400/10 dark:text-indigo-400">
                    <Plus size={19} />
                  </div>

                  <div>
                    <h3 className="font-semibold text-[var(--text)]">
                      {editingStudent ? "Edit student" : "Add a student"}
                    </h3>

                    <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                      {editingStudent
                        ? "Update the selected student's information."
                        : "Register a new student record."}
                    </p>
                  </div>
                </div>

                <AddStudent
                  editingStudent={editingStudent}
                  setEditingStudent={setEditingStudent}
                  fetchStudents={fetchStudents}
                />
              </div>

              <div className="min-w-0 overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[var(--shadow-sm)] sm:p-6">
                <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-600 dark:bg-teal-400/10 dark:text-teal-400">
                      <Users size={19} />
                    </div>

                    <div>
                      <h3 className="font-semibold text-[var(--text)]">
                        Student directory
                      </h3>

                      <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                        Browse and manage registered learners.
                      </p>
                    </div>
                  </div>

                  <span className="rounded-lg border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-1.5 text-xs font-semibold text-[var(--text-secondary)]">
                    {studentsLoading
                      ? "Loading..."
                      : `${studentCount} students`}
                  </span>
                </div>

                <StudentList
                  students={students}
                  setEditingStudent={setEditingStudent}
                  fetchStudents={fetchStudents}
                />
              </div>
            </div>
          </section>

          {/* STUDENT ANALYTICS — HEADING IS OWNED BY StudentChart */}
          <section className="min-w-0 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[var(--shadow-sm)] sm:p-6">
            {studentsLoading ? (
              <div className="flex min-h-[280px] flex-col items-center justify-center text-center">
                <RefreshCw
                  size={23}
                  className="animate-spin text-[var(--brand)]"
                />

                <p className="mt-3 text-sm text-[var(--text-muted)]">
                  Loading student analytics...
                </p>
              </div>
            ) : (
              <StudentChart students={students} />
            )}
          </section>

          {/* QUICK TASKS */}
          <section
            id="admin-tasks"
            className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[var(--shadow-sm)] sm:p-6"
          >
            <div className="mb-5 flex items-start justify-between gap-3">
              <div>
                <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-[var(--brand)]">
                  Personal productivity
                </p>

                <h2 className="text-lg font-bold text-[var(--text)]">
                  Quick tasks
                </h2>

                <p className="mt-1 text-xs text-[var(--text-muted)]">
                  Keep track of your administrative to-dos.
                </p>
              </div>

              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-400/10 dark:text-indigo-400">
                <ClipboardList size={19} />
              </div>
            </div>

            <form
              className="mb-5 flex gap-2"
              onSubmit={(event) => {
                event.preventDefault();
                addTask();
              }}
            >
              <input
                type="text"
                value={newTask}
                onChange={(event) => setNewTask(event.target.value)}
                placeholder="Add a task to your list..."
                aria-label="New task"
                className="min-w-0 flex-1 rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-4 py-3 text-sm text-[var(--text)] outline-none transition placeholder:text-[var(--text-muted)] focus:border-[var(--brand)] focus:ring-2 focus:ring-[var(--brand)]/10"
              />

              <button
                type="submit"
                disabled={!newTask.trim()}
                className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-[var(--brand)] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[var(--brand-hover)] disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Plus size={16} />
                <span className="hidden sm:inline">Add task</span>
                <span className="sm:hidden">Add</span>
              </button>
            </form>

            <div className="mb-4 flex flex-wrap gap-2">
              <span className="rounded-lg bg-[var(--surface-muted)] px-3 py-2 text-xs text-[var(--text-muted)]">
                <strong className="text-[var(--text)]">
                  {tasks.length}
                </strong>{" "}
                total
              </span>

              <span className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-700 dark:bg-amber-400/10 dark:text-amber-300">
                <strong>{pendingTasks}</strong> pending
              </span>

              <span className="rounded-lg bg-emerald-50 px-3 py-2 text-xs text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300">
                <strong>{completedTasks}</strong> completed
              </span>
            </div>

            <div className="max-h-[360px] space-y-2 overflow-y-auto">
              {tasks.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[var(--border)] px-4 py-10 text-center">
                  <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-[var(--surface-muted)] text-[var(--text-muted)]">
                    <Clock3 size={20} />
                  </div>

                  <p className="text-sm font-semibold text-[var(--text)]">
                    Nothing on your list yet
                  </p>

                  <p className="mt-1 text-xs text-[var(--text-muted)]">
                    Add a task to keep your next steps organized.
                  </p>
                </div>
              ) : (
                tasks.map((task) => (
                  <div
                    key={task.id}
                    className="group flex items-center gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3 transition hover:bg-[var(--surface-muted)]"
                  >
                    <button
                      type="button"
                      onClick={() => toggleTask(task.id)}
                      aria-label={
                        task.completed
                          ? "Mark task as incomplete"
                          : "Mark task as complete"
                      }
                      className={`shrink-0 transition ${
                        task.completed
                          ? "text-emerald-500"
                          : "text-[var(--text-muted)] hover:text-[var(--brand)]"
                      }`}
                    >
                      {task.completed ? (
                        <CheckCircle2 size={19} />
                      ) : (
                        <Circle size={19} />
                      )}
                    </button>

                    <span
                      className={`min-w-0 flex-1 break-words text-sm ${
                        task.completed
                          ? "text-[var(--text-muted)] line-through"
                          : "text-[var(--text)]"
                      }`}
                    >
                      {task.text}
                    </span>

                    {task.completed && (
                      <span className="hidden text-[10px] font-semibold text-emerald-600 dark:text-emerald-400 sm:inline">
                        Done
                      </span>
                    )}

                    <button
                      type="button"
                      onClick={() => deleteTask(task.id)}
                      aria-label="Delete task"
                      className="shrink-0 rounded-lg p-2 text-[var(--text-muted)] transition hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-400/10 dark:hover:text-rose-400"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                ))
              )}
            </div>
          </section>

          {/* FOOTER */}
          <footer className="flex flex-col gap-2 border-t border-[var(--border)] py-6 text-xs text-[var(--text-muted)] sm:flex-row sm:items-center sm:justify-between">
            <p>
              <span className="font-semibold text-[var(--text)]">
                EduNexus
              </span>
              <span className="mx-2">·</span>
              Campus Coordination & Academic Continuity Platform
            </p>

            <span>Administration workspace</span>
          </footer>
        </div>
      </div>
    </Sidebar>
  );
}

export default AdminDashboard;