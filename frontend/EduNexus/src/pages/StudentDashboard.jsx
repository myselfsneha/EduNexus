
import { useCallback, useEffect, useState } from "react";
import {
  UserRound,
  GraduationCap,
  Mail,
  CalendarDays,
  ShieldCheck,
  ClipboardList,
  CheckCircle2,
  Circle,
  Plus,
  Trash2,
  ArrowRight,
  Clock3,
  RefreshCw,
  AlertCircle,
  BookOpen,
  Sparkles,
} from "lucide-react";

import API from "../api";
import Sidebar from "../components/Sidebar";
import { useTheme } from "../context/ThemeContext";

function StudentDashboard() {
  const { darkMode } = useTheme();

  const [student, setStudent] = useState(null);

  const [tasks, setTasks] = useState(() => {
    try {
      const savedTasks = JSON.parse(
        localStorage.getItem("studentTasks") || "[]"
      );

      return Array.isArray(savedTasks) ? savedTasks : [];
    } catch {
      return [];
    }
  });

  const [newTask, setNewTask] = useState("");
  const [profileLoading, setProfileLoading] = useState(true);
  const [profileError, setProfileError] = useState(false);

  const isDark = Boolean(darkMode);

  const surface = isDark
    ? "border-slate-800 bg-slate-900"
    : "border-slate-200 bg-white";

  const heading = isDark ? "text-slate-100" : "text-slate-900";
  const muted = isDark ? "text-slate-400" : "text-slate-500";

  const softSurface = isDark
    ? "border-slate-800 bg-slate-950/60"
    : "border-slate-100 bg-slate-50";

  const inputStyle = isDark
    ? "border-slate-700 bg-slate-950 text-slate-100 placeholder:text-slate-500 focus:border-indigo-400"
    : "border-slate-200 bg-white text-slate-900 placeholder:text-slate-400 focus:border-indigo-500";

  const fetchProfile = useCallback(async () => {
    setProfileLoading(true);
    setProfileError(false);

    try {
      const response = await API.get("/auth/me");
      setStudent(response.data.user);
    } catch (error) {
      console.error("Failed to fetch student profile:", error);
      setProfileError(true);
    } finally {
      setProfileLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    const initialize = async () => {
      await Promise.resolve();

      if (!cancelled) {
        fetchProfile();
      }
    };

    initialize();

    return () => {
      cancelled = true;
    };
  }, [fetchProfile]);

  const handleLogout = () => {
    localStorage.clear();
    window.location.href = "/";
  };

  const saveTasks = (updatedTasks) => {
    setTasks(updatedTasks);

    localStorage.setItem(
      "studentTasks",
      JSON.stringify(updatedTasks)
    );
  };

  const addTask = (event) => {
    event.preventDefault();

    const trimmedTask = newTask.trim();

    if (!trimmedTask) return;

    const updatedTasks = [
      ...tasks,
      {
        id: Date.now(),
        text: trimmedTask,
        completed: false,
      },
    ];

    saveTasks(updatedTasks);
    setNewTask("");
  };

  const toggleTask = (id) => {
    const updatedTasks = tasks.map((task) =>
      task.id === id
        ? { ...task, completed: !task.completed }
        : task
    );

    saveTasks(updatedTasks);
  };

  const deleteTask = (id) => {
    saveTasks(tasks.filter((task) => task.id !== id));
  };

  const completedTasks = tasks.filter(
    (task) => task.completed
  ).length;

  const pendingTasks = tasks.length - completedTasks;

  const completionPercentage = tasks.length
    ? Math.round((completedTasks / tasks.length) * 100)
    : 0;

  const joinedDate = student?.created_at
    ? new Date(student.created_at)
    : null;

  const formattedJoinedDate =
    joinedDate && !Number.isNaN(joinedDate.getTime())
      ? joinedDate.toLocaleDateString("en-IN", {
          day: "numeric",
          month: "short",
          year: "numeric",
        })
      : "Not available";

  const stats = [
    {
      label: "Account role",
      value: student?.role || "Student",
      icon: ShieldCheck,
      accent: "indigo",
    },
    {
      label: "Member since",
      value: formattedJoinedDate,
      icon: CalendarDays,
      accent: "teal",
    },
    {
      label: "Student ID",
      value: `#${student?.id ?? "—"}`,
      icon: GraduationCap,
      accent: "blue",
    },
    {
      label: "Tasks completed",
      value: `${completedTasks}/${tasks.length}`,
      icon: CheckCircle2,
      accent: "emerald",
    },
  ];

  const accentStyles = {
    indigo: "bg-indigo-500/10 text-indigo-500",
    teal: "bg-teal-500/10 text-teal-500",
    blue: "bg-sky-500/10 text-sky-500",
    emerald: "bg-emerald-500/10 text-emerald-500",
  };

  return (
    <Sidebar role="student">
      <main className="mx-auto w-full max-w-[1500px] space-y-7 p-4 sm:p-6 lg:p-8">
        {profileLoading ? (
          <div className="flex min-h-[65vh] items-center justify-center">
            <div className={`w-full max-w-sm rounded-2xl border p-8 text-center ${surface}`}>
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-500/10 text-indigo-500">
                <GraduationCap size={28} />
              </div>

              <div className="mx-auto mt-6 h-8 w-8 animate-spin rounded-full border-[3px] border-indigo-500/20 border-t-indigo-500" />

              <h2 className={`mt-5 text-lg font-bold ${heading}`}>
                Preparing your workspace
              </h2>

              <p className={`mt-2 text-sm ${muted}`}>
                Fetching your student profile...
              </p>
            </div>
          </div>
        ) : profileError || !student ? (
          <div className="flex min-h-[65vh] items-center justify-center">
            <div className={`w-full max-w-md rounded-2xl border p-8 text-center ${surface}`}>
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-500/10 text-rose-500">
                <AlertCircle size={26} />
              </div>

              <h2 className={`mt-5 text-xl font-bold ${heading}`}>
                Couldn't load your profile
              </h2>

              <p className={`mt-2 text-sm leading-6 ${muted}`}>
                Your student information couldn't be retrieved.
                Check your connection and try again.
              </p>

              <div className="mt-6 flex flex-wrap justify-center gap-3">
                <button
                  type="button"
                  onClick={fetchProfile}
                  className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700"
                >
                  <RefreshCw size={15} />
                  Try again
                </button>

                <button
                  type="button"
                  onClick={handleLogout}
                  className={`rounded-xl border px-5 py-2.5 text-sm font-semibold transition hover:bg-slate-500/10 ${isDark ? "border-slate-700 text-slate-300" : "border-slate-200 text-slate-700"}`}
                >
                  Back to login
                </button>
              </div>
            </div>
          </div>
        ) : (
          <>
            {/* Page heading */}
            <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div>
                <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-indigo-500">
                  <GraduationCap size={15} />
                  Student workspace
                </div>

                <h1 className={`text-2xl font-bold tracking-tight sm:text-3xl ${heading}`}>
                  Your learning space
                </h1>

                <p className={`mt-1.5 text-sm ${muted}`}>
                  Your academic information and personal task planner.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-2 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-3 py-2 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  Account active
                </span>
              </div>
            </section>

            {/* Welcome panel */}
            <section className="relative overflow-hidden rounded-2xl border border-indigo-500/15 bg-gradient-to-br from-indigo-950 via-slate-900 to-slate-800 p-6 text-white shadow-sm sm:p-8">
              <div className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-indigo-500/15 blur-3xl" />

              <div className="relative flex flex-col justify-between gap-7 lg:flex-row lg:items-center">
                <div className="flex min-w-0 items-start gap-4 sm:gap-5">
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-white/10 bg-white/10 text-white sm:h-16 sm:w-16">
                    <UserRound size={29} />
                  </div>

                  <div className="min-w-0">
                    <p className="text-xs font-semibold uppercase tracking-[0.16em] text-indigo-200">
                      Welcome back
                    </p>

                    <h2 className="mt-2 break-words text-2xl font-bold tracking-tight sm:text-3xl">
                      {student.name || "Student"}
                    </h2>

                    <p className="mt-2 max-w-xl text-sm leading-6 text-slate-300">
                      Keep your academic information organised
                      and make steady progress with your personal
                      task planner.
                    </p>

                    <div className="mt-4 flex flex-wrap gap-2">
                      <span className="inline-flex items-center gap-2 rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-xs text-slate-200">
                        <GraduationCap size={14} />
                        {student.role || "Student"}
                      </span>

                      <span className="inline-flex min-w-0 items-center gap-2 rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-xs text-slate-200">
                        <Mail size={14} className="shrink-0" />
                        <span className="max-w-[220px] truncate">
                          {student.email || "Email unavailable"}
                        </span>
                      </span>
                    </div>
                  </div>
                </div>

                <div className="w-full rounded-xl border border-white/10 bg-white/[0.06] p-5 backdrop-blur-sm lg:max-w-[245px]">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-slate-300">
                      Task completion
                    </span>
                    <ClipboardList size={17} className="text-indigo-300" />
                  </div>

                  <div className="mt-3 flex items-baseline gap-2">
                    <span className="text-4xl font-bold tabular-nums">
                      {completionPercentage}%
                    </span>
                    <span className="text-xs text-slate-400">
                      completed
                    </span>
                  </div>

                  <div className="mt-4 h-2 overflow-hidden rounded-full bg-white/10">
                    <div
                      className="h-full rounded-full bg-teal-400 transition-all duration-500"
                      style={{ width: `${completionPercentage}%` }}
                    />
                  </div>

                  <p className="mt-3 text-xs text-slate-400">
                    {pendingTasks} pending · {completedTasks} completed
                  </p>
                </div>
              </div>
            </section>

            {/* Overview cards */}
            <section>
              <div className="mb-4">
                <h2 className={`text-lg font-bold ${heading}`}>
                  Account overview
                </h2>
                <p className={`mt-1 text-sm ${muted}`}>
                  A quick look at your student account.
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {stats.map((stat) => {
                  const Icon = stat.icon;

                  return (
                    <article
                      key={stat.label}
                      className={`rounded-2xl border p-5 transition-shadow hover:shadow-md ${surface}`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className={`text-sm ${muted}`}>
                            {stat.label}
                          </p>

                          <p className={`mt-3 break-words text-xl font-bold ${heading}`}>
                            {stat.value}
                          </p>
                        </div>

                        <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${accentStyles[stat.accent]}`}>
                          <Icon size={20} />
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>

            {/* Profile and account information */}
            <section id="profile" className="grid gap-5 xl:grid-cols-[1.1fr_0.9fr]">
              <article className={`overflow-hidden rounded-2xl border ${surface}`}>
                <div className={`flex items-center gap-3 border-b px-5 py-4 ${isDark ? "border-slate-800" : "border-slate-100"}`}>
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-500">
                    <UserRound size={19} />
                  </div>

                  <div>
                    <h2 className={`font-bold ${heading}`}>
                      My profile
                    </h2>
                    <p className={`text-xs ${muted}`}>
                      Your registered account information
                    </p>
                  </div>
                </div>

                <div className="p-5 sm:p-6">
                  <div className="flex flex-col items-center border-b border-dashed border-slate-500/20 pb-6 text-center">
                    <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-indigo-500/10 text-indigo-500">
                      <GraduationCap size={30} />
                    </div>

                    <h3 className={`mt-3 text-lg font-bold ${heading}`}>
                      {student.name || "Student"}
                    </h3>

                    <p className={`mt-1 break-all text-sm ${muted}`}>
                      {student.email || "Email unavailable"}
                    </p>
                  </div>

                  <div className="mt-5 grid gap-4 sm:grid-cols-2">
                    <ProfileField
                      label="Student ID"
                      value={`#${student.id ?? "—"}`}
                      icon={<GraduationCap size={16} />}
                      isDark={isDark}
                    />

                    <ProfileField
                      label="Account role"
                      value={student.role || "Student"}
                      icon={<ShieldCheck size={16} />}
                      isDark={isDark}
                    />

                    <ProfileField
                      label="Email address"
                      value={student.email || "Not available"}
                      icon={<Mail size={16} />}
                      isDark={isDark}
                    />

                    <ProfileField
                      label="Member since"
                      value={formattedJoinedDate}
                      icon={<CalendarDays size={16} />}
                      isDark={isDark}
                    />
                  </div>
                </div>
              </article>

              {/* Academic information */}
              <article className={`overflow-hidden rounded-2xl border ${surface}`}>
                <div className={`flex items-center gap-3 border-b px-5 py-4 ${isDark ? "border-slate-800" : "border-slate-100"}`}>
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-500/10 text-teal-500">
                    <BookOpen size={19} />
                  </div>

                  <div>
                    <h2 className={`font-bold ${heading}`}>
                      Academic workspace
                    </h2>
                    <p className={`text-xs ${muted}`}>
                      Your personal academic organisation
                    </p>
                  </div>
                </div>

                <div className="space-y-4 p-5 sm:p-6">
                  <div className={`rounded-xl border p-4 ${softSurface}`}>
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-500">
                        <ClipboardList size={19} />
                      </div>

                      <div>
                        <p className={`text-sm font-semibold ${heading}`}>
                          Personal task planner
                        </p>
                        <p className={`mt-0.5 text-xs ${muted}`}>
                          Create and track your own tasks.
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className={`rounded-xl border p-4 ${softSurface}`}>
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-500/10 text-teal-500">
                        <CalendarDays size={19} />
                      </div>

                      <div>
                        <p className={`text-sm font-semibold ${heading}`}>
                          Academic records
                        </p>
                        <p className={`mt-0.5 text-xs ${muted}`}>
                          Your account is connected to EduNexus.
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className={`rounded-xl border p-4 ${softSurface}`}>
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/10 text-amber-500">
                        <Clock3 size={19} />
                      </div>

                      <div>
                        <p className={`text-sm font-semibold ${heading}`}>
                          Stay organised
                        </p>
                        <p className={`mt-0.5 text-xs ${muted}`}>
                          Use your task list to plan your next steps.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </article>
            </section>

            {/* Task manager */}
            <section
              id="tasks"
              className={`overflow-hidden rounded-2xl border ${surface}`}
            >
              <div className={`flex flex-col justify-between gap-4 border-b p-5 sm:flex-row sm:items-center sm:px-6 ${isDark ? "border-slate-800" : "border-slate-100"}`}>
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-500">
                    <ClipboardList size={21} />
                  </div>

                  <div>
                    <h2 className={`text-lg font-bold ${heading}`}>
                      My tasks
                    </h2>
                    <p className={`mt-0.5 text-sm ${muted}`}>
                      Organise your work and track your progress.
                    </p>
                  </div>
                </div>

                <div className="flex gap-2">
                  <div className={`rounded-xl border px-3 py-2 ${isDark ? "border-slate-800 bg-slate-950" : "border-slate-200 bg-slate-50"}`}>
                    <p className={`text-xs ${muted}`}>Pending</p>
                    <p className="mt-0.5 text-lg font-bold tabular-nums text-amber-500">
                      {pendingTasks}
                    </p>
                  </div>

                  <div className={`rounded-xl border px-3 py-2 ${isDark ? "border-slate-800 bg-slate-950" : "border-slate-200 bg-slate-50"}`}>
                    <p className={`text-xs ${muted}`}>Completed</p>
                    <p className="mt-0.5 text-lg font-bold tabular-nums text-emerald-500">
                      {completedTasks}
                    </p>
                  </div>
                </div>
              </div>

              <div className="grid gap-6 p-5 sm:p-6 lg:grid-cols-[minmax(0,1fr)_280px]">
                <div>
                  <form
                    onSubmit={addTask}
                    className="flex flex-col gap-2 sm:flex-row"
                  >
                    <input
                      type="text"
                      value={newTask}
                      onChange={(event) => setNewTask(event.target.value)}
                      placeholder="Add a task or academic goal..."
                      aria-label="New task"
                      className={`min-w-0 flex-1 rounded-xl border px-4 py-3 text-sm outline-none transition focus:ring-4 focus:ring-indigo-500/10 ${inputStyle}`}
                    />

                    <button
                      type="submit"
                      disabled={!newTask.trim()}
                      className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <Plus size={17} />
                      Add task
                    </button>
                  </form>

                  <div className="mt-5 space-y-2.5">
                    {tasks.length === 0 ? (
                      <div className={`rounded-xl border border-dashed p-8 text-center ${isDark ? "border-slate-700 bg-slate-950/40" : "border-slate-200 bg-slate-50"}`}>
                        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-500">
                          <Sparkles size={22} />
                        </div>

                        <h3 className={`mt-4 text-sm font-semibold ${heading}`}>
                          Your task list is clear
                        </h3>

                        <p className={`mt-1.5 text-sm ${muted}`}>
                          Add your first task to start organising your work.
                        </p>
                      </div>
                    ) : (
                      tasks.map((task) => (
                        <article
                          key={task.id}
                          className={`flex items-center gap-3 rounded-xl border p-3.5 transition ${isDark ? "border-slate-800 bg-slate-950/40 hover:border-slate-700" : "border-slate-100 bg-slate-50 hover:border-slate-200"}`}
                        >
                          <button
                            type="button"
                            onClick={() => toggleTask(task.id)}
                            aria-label={
                              task.completed
                                ? `Mark ${task.text} as pending`
                                : `Complete ${task.text}`
                            }
                            className={`shrink-0 rounded-full transition ${
                              task.completed
                                ? "text-emerald-500"
                                : muted
                            }`}
                          >
                            {task.completed ? (
                              <CheckCircle2 size={21} />
                            ) : (
                              <Circle size={21} />
                            )}
                          </button>

                          <span className={`min-w-0 flex-1 break-words text-sm font-medium ${task.completed ? `line-through ${muted}` : heading}`}>
                            {task.text}
                          </span>

                          <button
                            type="button"
                            onClick={() => deleteTask(task.id)}
                            aria-label={`Delete ${task.text}`}
                            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-400 transition hover:bg-rose-500/10 hover:text-rose-500"
                          >
                            <Trash2 size={16} />
                          </button>
                        </article>
                      ))
                    )}
                  </div>
                </div>

                {/* Progress panel */}
                <aside className={`flex flex-col justify-between rounded-xl border p-5 ${isDark ? "border-indigo-500/15 bg-indigo-500/[0.06]" : "border-indigo-100 bg-indigo-50/70"}`}>
                  <div>
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-white">
                      <GraduationCap size={21} />
                    </div>

                    <h3 className={`mt-4 text-lg font-bold ${heading}`}>
                      Your progress
                    </h3>

                    <p className={`mt-1 text-sm leading-6 ${muted}`}>
                      Every completed task is a step forward.
                      Keep building momentum.
                    </p>

                    <div className="mt-6">
                      <div className="mb-2 flex items-center justify-between text-sm">
                        <span className={muted}>
                          Completion
                        </span>
                        <span className="font-bold text-indigo-500">
                          {completionPercentage}%
                        </span>
                      </div>

                      <div className={`h-2.5 overflow-hidden rounded-full ${isDark ? "bg-slate-800" : "bg-white"}`}>
                        <div
                          className="h-full rounded-full bg-indigo-600 transition-all duration-500"
                          style={{ width: `${completionPercentage}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  <div className={`mt-6 flex items-start gap-2.5 rounded-xl border p-3 ${isDark ? "border-slate-700 bg-slate-950/40" : "border-white bg-white/70"}`}>
                    <ArrowRight size={16} className="mt-0.5 shrink-0 text-indigo-500" />
                    <p className={`text-xs leading-5 ${muted}`}>
                      Break larger assignments into smaller,
                      manageable tasks.
                    </p>
                  </div>
                </aside>
              </div>
            </section>

            {/* Footer */}
            <footer className={`flex flex-col justify-between gap-2 border-t py-5 text-xs sm:flex-row ${isDark ? "border-slate-800 text-slate-500" : "border-slate-200 text-slate-500"}`}>
              <p>
                <span className="font-bold tracking-wide text-indigo-500">
                  EDUNEXUS
                </span>
                {" "}· Campus Coordination & Academic Continuity
              </p>

              <p>Student workspace</p>
            </footer>
          </>
        )}
      </main>
    </Sidebar>
  );
}

function ProfileField({ label, value, icon, isDark }) {
  return (
    <div className={`min-w-0 rounded-xl border p-3.5 ${isDark ? "border-slate-800 bg-slate-950/50" : "border-slate-100 bg-slate-50"}`}>
      <div className="flex items-center gap-2 text-indigo-500">
        {icon}
        <span className={`text-xs ${isDark ? "text-slate-400" : "text-slate-500"}`}>
          {label}
        </span>
      </div>

      <p className={`mt-2 break-words text-sm font-semibold ${isDark ? "text-slate-100" : "text-slate-800"}`}>
        {value}
      </p>
    </div>
  );
}

export default StudentDashboard;