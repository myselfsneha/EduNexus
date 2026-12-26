
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  CalendarCheck2,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  Filter,
  RefreshCw,
  Search,
  TrendingUp,
  Users,
  X,
  XCircle,
} from "lucide-react";

import API from "../api";
import { useTheme } from "../context/ThemeContext";

function getLocalDate() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function formatDate(value) {
  if (!value) return "—";

  const dateString = String(value).slice(0, 10);
  const parts = dateString.split("-");

  if (parts.length !== 3) return String(value);

  const [year, month, day] = parts;

  if (!year || !month || !day) return String(value);

  return `${day}/${month}/${year}`;
}

function Attendance() {
  const { darkMode } = useTheme();

  const [students, setStudents] = useState([]);
  const [attendance, setAttendance] = useState([]);

  const [formData, setFormData] = useState({
    student_id: "",
    date: getLocalDate(),
    status: "Present",
  });

  const [loadingStudents, setLoadingStudents] = useState(true);
  const [loadingAttendance, setLoadingAttendance] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [selectedDate, setSelectedDate] = useState("");
  const [message, setMessage] = useState(null);

  const panelClass = darkMode
    ? "border-slate-800 bg-slate-900"
    : "border-slate-200 bg-white";

  const headingClass = darkMode ? "text-slate-100" : "text-slate-900";
  const mutedClass = darkMode ? "text-slate-400" : "text-slate-500";

  const inputClass = `w-full rounded-xl border px-3.5 py-3 text-sm outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 disabled:cursor-not-allowed disabled:opacity-60 ${
    darkMode
      ? "border-slate-700 bg-slate-950 text-slate-100"
      : "border-slate-200 bg-white text-slate-800"
  }`;

  const fetchStudents = useCallback(async () => {
    setLoadingStudents(true);

    try {
      const res = await API.get("/students");
      setStudents(Array.isArray(res.data?.data) ? res.data.data : []);
    } catch (error) {
      console.error("Failed to fetch students:", error);
      setMessage({
        type: "error",
        text: "Unable to load students. Please refresh and try again.",
      });
    } finally {
      setLoadingStudents(false);
    }
  }, []);

  const fetchAttendance = useCallback(async () => {
    setLoadingAttendance(true);

    try {
      const res = await API.get("/attendance");
      setAttendance(Array.isArray(res.data?.data) ? res.data.data : []);
    } catch (error) {
      console.error("Failed to fetch attendance:", error);
      setMessage({
        type: "error",
        text: "Unable to load attendance records. Please try again.",
      });
    } finally {
      setLoadingAttendance(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    const initializeData = async () => {
      await Promise.resolve();

      if (cancelled) return;

      await Promise.all([fetchStudents(), fetchAttendance()]);
    };

    initializeData();

    return () => {
      cancelled = true;
    };
  }, [fetchStudents, fetchAttendance]);

  const studentById = useMemo(
    () =>
      new Map(
        students.map((student) => [String(student.id), student])
      ),
    [students]
  );

  const updateForm = (field, value) => {
    setFormData((current) => ({
      ...current,
      [field]: value,
    }));
  };

  const refreshData = () => {
    setMessage(null);
    fetchStudents();
    fetchAttendance();
  };

  const clearFilters = () => {
    setSearch("");
    setStatusFilter("All");
    setSelectedDate("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setMessage(null);

    if (!formData.student_id || !formData.date || !formData.status) {
      setMessage({
        type: "error",
        text: "Please complete all attendance fields.",
      });
      return;
    }

    setSubmitting(true);

    try {
      await API.post("/attendance", formData);

      setFormData({
        student_id: "",
        date: getLocalDate(),
        status: "Present",
      });

      setMessage({
        type: "success",
        text: "Attendance marked successfully.",
      });

      await fetchAttendance();
    } catch (error) {
      console.error("Failed to mark attendance:", error);

      setMessage({
        type: "error",
        text:
          error.response?.data?.message ||
          "Failed to mark attendance. Please try again.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const filteredAttendance = useMemo(() => {
    const query = search.trim().toLowerCase();

    return attendance.filter((record) => {
      const student = studentById.get(String(record.student_id));
      const studentName = student?.name || "";
      const studentEmail = student?.email || "";
      const recordDate = String(record.date || "").slice(0, 10);
      const recordStatus = String(record.status || "");

      const matchesSearch =
        !query ||
        String(record.student_id ?? "").toLowerCase().includes(query) ||
        studentName.toLowerCase().includes(query) ||
        studentEmail.toLowerCase().includes(query) ||
        recordDate.toLowerCase().includes(query) ||
        recordStatus.toLowerCase().includes(query);

      const matchesStatus =
        statusFilter === "All" || recordStatus === statusFilter;

      const matchesDate = !selectedDate || recordDate === selectedDate;

      return matchesSearch && matchesStatus && matchesDate;
    });
  }, [attendance, studentById, search, statusFilter, selectedDate]);

  const presentCount = attendance.filter(
    (record) => record.status === "Present"
  ).length;

  const absentCount = attendance.filter(
    (record) => record.status === "Absent"
  ).length;

  const attendanceRate =
    attendance.length > 0
      ? Math.round((presentCount / attendance.length) * 100)
      : 0;

  const statCards = [
    {
      label: "Total records",
      value: attendance.length,
      detail: "All recorded entries",
      icon: ClipboardList,
      tone: "indigo",
    },
    {
      label: "Present",
      value: presentCount,
      detail: "Marked present",
      icon: CheckCircle2,
      tone: "emerald",
    },
    {
      label: "Absent",
      value: absentCount,
      detail: "Marked absent",
      icon: XCircle,
      tone: "rose",
    },
    {
      label: "Attendance rate",
      value: `${attendanceRate}%`,
      detail: "Of recorded entries",
      icon: TrendingUp,
      tone: "teal",
    },
  ];

  const statTone = {
    indigo: darkMode
      ? "bg-indigo-400/10 text-indigo-300"
      : "bg-indigo-50 text-indigo-600",
    emerald: darkMode
      ? "bg-emerald-400/10 text-emerald-300"
      : "bg-emerald-50 text-emerald-600",
    rose: darkMode
      ? "bg-rose-400/10 text-rose-300"
      : "bg-rose-50 text-rose-600",
    teal: darkMode
      ? "bg-teal-400/10 text-teal-300"
      : "bg-teal-50 text-teal-700",
  };

  const statusBadge = (status) => {
    if (status === "Present") {
      return darkMode
        ? "bg-emerald-400/10 text-emerald-300"
        : "bg-emerald-50 text-emerald-700";
    }

    if (status === "Absent") {
      return darkMode
        ? "bg-rose-400/10 text-rose-300"
        : "bg-rose-50 text-rose-700";
    }

    return darkMode
      ? "bg-slate-800 text-slate-300"
      : "bg-slate-100 text-slate-600";
  };

  const hasActiveFilters =
    search.trim() !== "" || statusFilter !== "All" || selectedDate !== "";

  return (
    <div className="min-h-full">
      <div className="mx-auto w-full max-w-[1440px] space-y-6">
        {/* Page heading */}
        <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-indigo-600 dark:text-indigo-400">
              <CalendarCheck2 size={15} />
              Academic operations
            </div>

            <h1
              className={`text-2xl font-bold tracking-tight sm:text-3xl ${headingClass}`}
            >
              Attendance
            </h1>

            <p className={`mt-2 max-w-2xl text-sm leading-6 ${mutedClass}`}>
              Record student attendance and review daily attendance history.
            </p>
          </div>

          <button
            type="button"
            onClick={refreshData}
            disabled={loadingStudents || loadingAttendance}
            className={`inline-flex items-center justify-center gap-2 self-start rounded-xl border px-4 py-2.5 text-sm font-semibold transition hover:border-indigo-300 hover:text-indigo-600 disabled:cursor-not-allowed disabled:opacity-50 sm:self-auto ${
              darkMode
                ? "border-slate-700 bg-slate-900 text-slate-300"
                : "border-slate-200 bg-white text-slate-700"
            }`}
          >
            <RefreshCw
              size={16}
              className={
                loadingStudents || loadingAttendance ? "animate-spin" : ""
              }
            />
            Refresh
          </button>
        </header>

        {/* Feedback */}
        {message && (
          <div
            role="status"
            className={`flex items-start gap-3 rounded-xl border px-4 py-3 text-sm ${
              message.type === "success"
                ? darkMode
                  ? "border-emerald-800 bg-emerald-950/50 text-emerald-300"
                  : "border-emerald-200 bg-emerald-50 text-emerald-800"
                : darkMode
                  ? "border-rose-900 bg-rose-950/40 text-rose-300"
                  : "border-rose-200 bg-rose-50 text-rose-800"
            }`}
          >
            {message.type === "success" ? (
              <CheckCircle2 size={18} className="mt-0.5 shrink-0" />
            ) : (
              <XCircle size={18} className="mt-0.5 shrink-0" />
            )}

            <p className="flex-1">{message.text}</p>

            <button
              type="button"
              onClick={() => setMessage(null)}
              className="rounded-md p-0.5 opacity-70 transition hover:opacity-100"
              aria-label="Dismiss message"
            >
              <X size={16} />
            </button>
          </div>
        )}

        {/* Summary */}
        <section
          aria-label="Attendance summary"
          className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
        >
          {statCards.map((stat) => {
            const Icon = stat.icon;

            return (
              <article
                key={stat.label}
                className={`rounded-2xl border p-5 shadow-sm ${panelClass}`}
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className={`text-sm font-medium ${mutedClass}`}>
                      {stat.label}
                    </p>
                    <p
                      className={`mt-3 text-3xl font-bold tracking-tight ${headingClass}`}
                    >
                      {loadingAttendance ? "—" : stat.value}
                    </p>
                    <p className={`mt-1 text-xs ${mutedClass}`}>
                      {stat.detail}
                    </p>
                  </div>

                  <div
                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${statTone[stat.tone]}`}
                  >
                    <Icon size={20} strokeWidth={2} />
                  </div>
                </div>
              </article>
            );
          })}
        </section>

        {/* Mark attendance */}
        <section className={`overflow-hidden rounded-2xl border shadow-sm ${panelClass}`}>
          <div
            className={`flex items-center gap-3 border-b px-5 py-5 sm:px-6 ${
              darkMode ? "border-slate-800" : "border-slate-100"
            }`}
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-white">
              <CalendarCheck2 size={19} />
            </div>

            <div>
              <h2 className={`font-semibold ${headingClass}`}>
                Mark attendance
              </h2>
              <p className={`mt-0.5 text-sm ${mutedClass}`}>
                Create a new attendance record for a student.
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="p-5 sm:p-6">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <div>
                <label
                  htmlFor="attendance-student"
                  className={`mb-2 block text-sm font-medium ${headingClass}`}
                >
                  Student <span className="text-rose-500">*</span>
                </label>

                <select
                  id="attendance-student"
                  value={formData.student_id}
                  onChange={(event) =>
                    updateForm("student_id", event.target.value)
                  }
                  className={inputClass}
                  required
                  disabled={loadingStudents || submitting}
                >
                  <option value="">
                    {loadingStudents
                      ? "Loading students..."
                      : students.length
                        ? "Select a student"
                        : "No students available"}
                  </option>

                  {students.map((student) => (
                    <option key={student.id} value={student.id}>
                      {student.name} · ID {student.id}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="attendance-date"
                  className={`mb-2 block text-sm font-medium ${headingClass}`}
                >
                  Attendance date <span className="text-rose-500">*</span>
                </label>

                <input
                  id="attendance-date"
                  type="date"
                  value={formData.date}
                  onChange={(event) =>
                    updateForm("date", event.target.value)
                  }
                  className={inputClass}
                  required
                  disabled={submitting}
                />
              </div>

              <div>
                <label
                  htmlFor="attendance-status"
                  className={`mb-2 block text-sm font-medium ${headingClass}`}
                >
                  Status <span className="text-rose-500">*</span>
                </label>

                <select
                  id="attendance-status"
                  value={formData.status}
                  onChange={(event) =>
                    updateForm("status", event.target.value)
                  }
                  className={inputClass}
                  required
                  disabled={submitting}
                >
                  <option value="Present">Present</option>
                  <option value="Absent">Absent</option>
                </select>
              </div>

              <div className="flex items-end">
                <button
                  type="submit"
                  disabled={
                    submitting || loadingStudents || students.length === 0
                  }
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 focus:outline-none focus:ring-4 focus:ring-indigo-500/20 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {submitting ? (
                    <>
                      <RefreshCw size={16} className="animate-spin" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <CheckCircle2 size={17} />
                      Mark attendance
                    </>
                  )}
                </button>
              </div>
            </div>

            <p className={`mt-4 text-xs ${mutedClass}`}>
              Required fields are marked with an asterisk. Attendance is saved
              using the existing EduNexus API.
            </p>
          </form>
        </section>

        {/* Attendance records */}
        <section className={`overflow-hidden rounded-2xl border shadow-sm ${panelClass}`}>
          <div
            className={`border-b px-5 py-5 sm:px-6 ${
              darkMode ? "border-slate-800" : "border-slate-100"
            }`}
          >
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className={`font-semibold ${headingClass}`}>
                  Attendance records
                </h2>
                <p className={`mt-1 text-sm ${mutedClass}`}>
                  Search and filter previously recorded attendance.
                </p>
              </div>

              <span
                className={`inline-flex w-fit items-center rounded-lg px-3 py-1.5 text-xs font-semibold ${
                  darkMode
                    ? "bg-slate-800 text-slate-300"
                    : "bg-slate-100 text-slate-600"
                }`}
              >
                {filteredAttendance.length}{" "}
                {filteredAttendance.length === 1 ? "record" : "records"}
              </span>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-[minmax(0,1.5fr)_minmax(160px,0.8fr)_minmax(160px,0.8fr)]">
              <div className="relative">
                <Search
                  size={17}
                  className={`pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 ${mutedClass}`}
                />
                <input
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search student, ID, email or status..."
                  aria-label="Search attendance records"
                  className={`${inputClass} pl-10`}
                />
              </div>

              <div>
                <label htmlFor="filter-status" className="sr-only">
                  Filter by status
                </label>
                <select
                  id="filter-status"
                  value={statusFilter}
                  onChange={(event) => setStatusFilter(event.target.value)}
                  className={inputClass}
                >
                  <option value="All">All statuses</option>
                  <option value="Present">Present only</option>
                  <option value="Absent">Absent only</option>
                </select>
              </div>

              <div className="relative">
                <CalendarDays
                  size={16}
                  className={`pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 ${mutedClass}`}
                />
                <label htmlFor="filter-date" className="sr-only">
                  Filter by date
                </label>
                <input
                  id="filter-date"
                  type="date"
                  value={selectedDate}
                  onChange={(event) => setSelectedDate(event.target.value)}
                  className={`${inputClass} pl-10`}
                  aria-label="Filter attendance by date"
                />
              </div>
            </div>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 transition hover:text-indigo-700 dark:text-indigo-400 dark:hover:text-indigo-300"
              >
                <Filter size={13} />
                Clear filters
                <X size={13} />
              </button>
            )}
          </div>

          {loadingAttendance ? (
            <div className="flex flex-col items-center justify-center px-6 py-16">
              <RefreshCw
                size={25}
                className="animate-spin text-indigo-500"
              />
              <p className={`mt-3 text-sm ${mutedClass}`}>
                Loading attendance records...
              </p>
            </div>
          ) : filteredAttendance.length === 0 ? (
            <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
              <div
                className={`flex h-14 w-14 items-center justify-center rounded-2xl ${
                  darkMode
                    ? "bg-slate-800 text-slate-400"
                    : "bg-slate-100 text-slate-400"
                }`}
              >
                {attendance.length === 0 ? (
                  <Users size={24} />
                ) : (
                  <Search size={24} />
                )}
              </div>

              <h3 className={`mt-4 text-sm font-semibold ${headingClass}`}>
                {attendance.length === 0
                  ? "No attendance records yet"
                  : "No matching records"}
              </h3>

              <p className={`mt-1.5 max-w-sm text-sm leading-6 ${mutedClass}`}>
                {attendance.length === 0
                  ? "New attendance entries will appear here after you mark attendance for a student."
                  : "Try adjusting your search or filters to find the records you need."}
              </p>

              {attendance.length > 0 && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="mt-4 rounded-lg border border-indigo-200 px-3.5 py-2 text-sm font-semibold text-indigo-600 transition hover:bg-indigo-50 dark:border-indigo-900 dark:text-indigo-300 dark:hover:bg-indigo-950/40"
                >
                  Reset filters
                </button>
              )}
            </div>
          ) : (
            <>
              {/* Mobile records */}
              <div className="grid grid-cols-1 gap-3 p-4 md:hidden">
                {filteredAttendance.map((record, index) => {
                  const student = studentById.get(
                    String(record.student_id)
                  );

                  return (
                    <article
                      key={
                        record.id ??
                        `${record.student_id}-${record.date}-${index}`
                      }
                      className={`rounded-xl border p-4 ${
                        darkMode
                          ? "border-slate-800 bg-slate-950/50"
                          : "border-slate-200 bg-slate-50/70"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className={`truncate text-sm font-semibold ${headingClass}`}>
                            {student?.name ||
                              `Student #${record.student_id}`}
                          </p>
                          {student?.email && (
                            <p className={`mt-1 truncate text-xs ${mutedClass}`}>
                              {student.email}
                            </p>
                          )}
                          <p className={`mt-1 text-xs ${mutedClass}`}>
                            Student ID: {record.student_id ?? "—"}
                          </p>
                        </div>

                        <span
                          className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${statusBadge(
                            record.status
                          )}`}
                        >
                          {record.status || "Unknown"}
                        </span>
                      </div>

                      <div
                        className={`mt-3 flex items-center gap-2 border-t pt-3 text-xs ${
                          darkMode
                            ? "border-slate-800 text-slate-400"
                            : "border-slate-200 text-slate-500"
                        }`}
                      >
                        <CalendarDays size={14} />
                        {formatDate(record.date)}
                      </div>
                    </article>
                  );
                })}
              </div>

              {/* Desktop records table */}
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full min-w-[650px] text-left">
                  <thead>
                    <tr
                      className={`text-xs font-semibold uppercase tracking-wider ${
                        darkMode
                          ? "bg-slate-950/70 text-slate-400"
                          : "bg-slate-50 text-slate-500"
                      }`}
                    >
                      <th className="px-6 py-3.5">Student</th>
                      <th className="px-6 py-3.5">Student ID</th>
                      <th className="px-6 py-3.5">Date</th>
                      <th className="px-6 py-3.5">Status</th>
                    </tr>
                  </thead>

                  <tbody>
                    {filteredAttendance.map((record, index) => {
                      const student = studentById.get(
                        String(record.student_id)
                      );

                      const studentName =
                        student?.name || `Student #${record.student_id}`;

                      return (
                        <tr
                          key={
                            record.id ??
                            `${record.student_id}-${record.date}-${index}`
                          }
                          className={`border-t transition-colors ${
                            darkMode
                              ? "border-slate-800 hover:bg-slate-800/40"
                              : "border-slate-100 hover:bg-slate-50"
                          }`}
                        >
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-3">
                              <div
                                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-sm font-bold ${
                                  darkMode
                                    ? "bg-indigo-400/10 text-indigo-300"
                                    : "bg-indigo-50 text-indigo-600"
                                }`}
                              >
                                {studentName
                                  .trim()
                                  .charAt(0)
                                  .toUpperCase()}
                              </div>

                              <div className="min-w-0">
                                <p className={`text-sm font-semibold ${headingClass}`}>
                                  {studentName}
                                </p>
                                {student?.email && (
                                  <p className={`mt-0.5 truncate text-xs ${mutedClass}`}>
                                    {student.email}
                                  </p>
                                )}
                              </div>
                            </div>
                          </td>

                          <td className={`px-6 py-4 text-sm ${mutedClass}`}>
                            {record.student_id ?? "—"}
                          </td>

                          <td className={`px-6 py-4 text-sm ${mutedClass}`}>
                            {formatDate(record.date)}
                          </td>

                          <td className="px-6 py-4">
                            <span
                              className={`inline-flex items-center gap-2 rounded-full px-2.5 py-1 text-xs font-semibold ${statusBadge(
                                record.status
                              )}`}
                            >
                              <span
                                className={`h-1.5 w-1.5 rounded-full ${
                                  record.status === "Present"
                                    ? "bg-emerald-500"
                                    : record.status === "Absent"
                                      ? "bg-rose-500"
                                      : "bg-slate-400"
                                }`}
                              />
                              {record.status || "Unknown"}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </>
          )}

          <footer
            className={`flex flex-col gap-1 border-t px-5 py-3.5 text-xs sm:flex-row sm:items-center sm:justify-between sm:px-6 ${
              darkMode
                ? "border-slate-800 text-slate-500"
                : "border-slate-100 text-slate-400"
            }`}
          >
            <span>EduNexus · Attendance management</span>
            <span>
              Showing {filteredAttendance.length} of {attendance.length} records
            </span>
          </footer>
        </section>
      </div>
    </div>
  );
}

export default Attendance;