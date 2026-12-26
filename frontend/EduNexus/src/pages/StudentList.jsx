
import { useMemo, useState } from "react";
import { toast } from "react-toastify";
import API from "../api";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import {
  Search,
  X,
  Users,
  GraduationCap,
  Mail,
  Phone,
  BookOpen,
  CalendarDays,
  MapPin,
  Eye,
  Pencil,
  Trash2,
  FileSpreadsheet,
  FileText,
  ChevronLeft,
  ChevronRight,
  Download,
  UserRound,
  ArrowUpRight,
  RefreshCw,
  ShieldAlert,
  Filter,
} from "lucide-react";
import { useTheme } from "../context/ThemeContext";

const STUDENTS_PER_PAGE = 5;

function escapeCSVValue(value) {
  let text = String(value ?? "");

  // Prevent spreadsheet formula injection.
  if (/^[\s]*[=+\-@\t\r]/.test(text)) {
    text = `'${text}`;
  }

  return `"${text.replace(/"/g, '""')}"`;
}

function StudentList({ setEditingStudent, students = [], fetchStudents }) {
  const { darkMode } = useTheme();
  const isDark = darkMode;
  const role = localStorage.getItem("role");

  const [search, setSearch] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  const colors = {
    panel: isDark
      ? "border-slate-800 bg-slate-950"
      : "border-slate-200 bg-white",
    heading: isDark ? "text-slate-100" : "text-slate-900",
    muted: isDark ? "text-slate-400" : "text-slate-500",
    subtle: isDark ? "text-slate-300" : "text-slate-700",
    border: isDark ? "border-slate-800" : "border-slate-100",
    input: isDark
      ? "border-slate-700 bg-slate-900 text-slate-100 placeholder:text-slate-500 focus:border-indigo-400"
      : "border-slate-200 bg-white text-slate-900 placeholder:text-slate-400 focus:border-indigo-500",
    row: isDark
      ? "border-slate-800 hover:bg-slate-900/70"
      : "border-slate-100 hover:bg-slate-50/80",
    soft: isDark ? "bg-slate-900" : "bg-slate-50",
  };

  const getStudentId = (student) => student?.id ?? student?._id;

  // Reset pagination when the search query changes.
  const handleSearchChange = (value) => {
    setCurrentPage(1);
    setSearch(value);
  };

  const clearSearch = () => {
    handleSearchChange("");
  };

  const filteredStudents = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return students;

    return students.filter((student) =>
      [
        student.name,
        student.email,
        student.course,
        student.year,
        student.phone,
      ].some((value) => String(value ?? "").toLowerCase().includes(query))
    );
  }, [students, search]);

  const totalPages = Math.ceil(filteredStudents.length / STUDENTS_PER_PAGE);
  const safePage = Math.min(currentPage, Math.max(totalPages, 1));

  const currentStudents = filteredStudents.slice(
    (safePage - 1) * STUDENTS_PER_PAGE,
    safePage * STUDENTS_PER_PAGE
  );

  const pageItems = useMemo(() => {
    const pages = Array.from(
      { length: totalPages },
      (_, index) => index + 1
    ).filter(
      (page) =>
        page === 1 ||
        page === totalPages ||
        Math.abs(page - safePage) <= 1
    );

    return pages.reduce((result, page, index) => {
      if (index > 0 && page - pages[index - 1] > 1) {
        result.push(`ellipsis-${page}`);
      }
      result.push(page);
      return result;
    }, []);
  }, [totalPages, safePage]);

  const deleteStudent = async (student) => {
    const id = getStudentId(student);

    if (!id) {
      toast.error("Student ID is missing");
      return;
    }

    const confirmed = window.confirm(
      "Are you sure you want to delete this student? This action cannot be undone."
    );

    if (!confirmed) return;

    try {
      setDeletingId(id);
      await API.delete(`/students/${id}`);

      toast.success("Student deleted successfully");

      if (
        selectedStudent &&
        String(getStudentId(selectedStudent)) === String(id)
      ) {
        setSelectedStudent(null);
      }

      await fetchStudents?.();
    } catch (error) {
      console.error("Failed to delete student:", error);
      toast.error("Failed to delete student");
    } finally {
      setDeletingId(null);
    }
  };

  // Export all student records as an Excel-compatible CSV file.
  const exportToExcel = () => {
    let url;

    try {
      const headers = [
        "Name",
        "Email",
        "Course",
        "Year",
        "Phone",
        "Address",
      ];

      const rows = students.map((student) =>
        [
          student.name,
          student.email,
          student.course,
          student.year,
          student.phone,
          student.address,
        ]
          .map(escapeCSVValue)
          .join(",")
      );

      const csvContent = [
        headers.map(escapeCSVValue).join(","),
        ...rows,
      ].join("\r\n");

      // UTF-8 BOM ensures correct Unicode display in Excel.
      const blob = new Blob(["\uFEFF", csvContent], {
        type: "text/csv;charset=utf-8;",
      });

      url = URL.createObjectURL(blob);

      const link = document.createElement("a");
      link.href = url;
      link.download = "edunexus-students.csv";

      document.body.appendChild(link);
      link.click();
      link.remove();

      toast.success("Student spreadsheet exported successfully");
    } catch (error) {
      console.error("CSV export failed:", error);
      toast.error("Could not export student spreadsheet");
    } finally {
      if (url) {
        window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      }
    }
  };

  const exportToPDF = () => {
    try {
      const doc = new jsPDF();

      doc.setFillColor(17, 24, 39);
      doc.rect(0, 0, 210, 34, "F");

      doc.setTextColor(255, 255, 255);
      doc.setFontSize(19);
      doc.setFont("helvetica", "bold");
      doc.text("EduNexus", 14, 15);

      doc.setFontSize(9);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(199, 210, 254);
      doc.text("STUDENT DIRECTORY REPORT", 14, 24);

      doc.setTextColor(100, 116, 139);
      doc.setFontSize(9);
      doc.text(`Total students: ${students.length}`, 14, 42);
      doc.text(`Generated: ${new Date().toLocaleDateString()}`, 196, 42, {
        align: "right",
      });

      autoTable(doc, {
        startY: 49,
        head: [["Name", "Email", "Course", "Year", "Phone"]],
        body: students.map((student) => [
          student.name ?? "",
          student.email ?? "",
          student.course ?? "",
          student.year ?? "",
          student.phone ?? "",
        ]),
        theme: "grid",
        headStyles: {
          fillColor: [79, 70, 229],
          textColor: [255, 255, 255],
          fontStyle: "bold",
        },
        alternateRowStyles: {
          fillColor: [245, 247, 250],
        },
        styles: {
          fontSize: 8,
          cellPadding: 3,
          overflow: "linebreak",
        },
        margin: { left: 14, right: 14 },
      });

      doc.save("edunexus-students-report.pdf");
      toast.success("PDF report exported");
    } catch (error) {
      console.error("PDF export failed:", error);
      toast.error("Could not export PDF report");
    }
  };

  const iconButton =
    "inline-flex h-9 w-9 items-center justify-center rounded-lg transition-colors disabled:cursor-not-allowed disabled:opacity-40";

  if (role !== "admin") {
    return (
      <div className={`flex min-h-64 flex-col items-center justify-center gap-3 rounded-2xl border p-8 text-center ${colors.panel}`}>
        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-rose-500/10 text-rose-500">
          <ShieldAlert size={22} />
        </div>
        <h2 className={`text-lg font-semibold ${colors.heading}`}>
          Access denied
        </h2>
        <p className={`max-w-sm text-sm ${colors.muted}`}>
          Administrator access is required to view the student directory.
        </p>
      </div>
    );
  }

  return (
    <section className="min-w-0 space-y-5">
      {/* Directory heading */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-indigo-600 dark:text-indigo-400">
            <GraduationCap size={15} />
            Academic records
          </div>
          <h2 className={`text-2xl font-semibold tracking-tight ${colors.heading}`}>
            Student directory
          </h2>
          <p className={`mt-1.5 text-sm ${colors.muted}`}>
            Manage student profiles, review records and export reports.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={exportToExcel}
            disabled={students.length === 0}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-teal-200 bg-teal-50 px-3.5 py-2.5 text-sm font-semibold text-teal-800 transition hover:bg-teal-100 disabled:cursor-not-allowed disabled:opacity-40 dark:border-teal-900/70 dark:bg-teal-500/10 dark:text-teal-300 dark:hover:bg-teal-500/15"
          >
            <FileSpreadsheet size={16} />
            Excel / CSV
            <Download size={13} />
          </button>

          <button
            type="button"
            onClick={exportToPDF}
            disabled={students.length === 0}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <FileText size={16} />
            PDF
            <Download size={13} />
          </button>
        </div>
      </div>

      {/* Summary and search */}
      <div className={`grid gap-4 rounded-2xl border p-4 shadow-sm shadow-slate-200/20 sm:grid-cols-[1fr_1.5fr] sm:items-center sm:p-5 dark:shadow-none ${colors.panel}`}>
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/10 dark:text-indigo-400">
            <Users size={21} />
          </div>
          <div>
            <p className={`text-2xl font-semibold tabular-nums ${colors.heading}`}>
              {students.length}
            </p>
            <p className={`text-xs ${colors.muted}`}>
              Total registered students
            </p>
          </div>
        </div>

        <div>
          <label className={`mb-2 block text-xs font-semibold ${colors.subtle}`}>
            Search student records
          </label>
          <div className="relative">
            <Search
              size={17}
              className={`pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 ${colors.muted}`}
            />
            <input
              type="search"
              value={search}
              onChange={(event) => handleSearchChange(event.target.value)}
              placeholder="Name, email, course, year or phone..."
              aria-label="Search students"
              className={`w-full rounded-xl border py-3 pl-10 pr-10 text-sm outline-none transition focus:ring-4 focus:ring-indigo-500/10 ${colors.input}`}
            />
            {search && (
              <button
                type="button"
                onClick={clearSearch}
                aria-label="Clear search"
                className={`absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 ${colors.muted} hover:text-indigo-500`}
              >
                <X size={15} />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Record count */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className={`text-sm ${colors.muted}`}>
          Showing{" "}
          <span className={`font-semibold ${colors.heading}`}>
            {filteredStudents.length === 0
              ? 0
              : (safePage - 1) * STUDENTS_PER_PAGE + 1}
            {"–"}
            {Math.min(
              safePage * STUDENTS_PER_PAGE,
              filteredStudents.length
            )}
          </span>{" "}
          of{" "}
          <span className={`font-semibold ${colors.heading}`}>
            {filteredStudents.length}
          </span>{" "}
          matching records
        </p>

        {search && (
          <button
            type="button"
            onClick={clearSearch}
            className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 dark:text-indigo-400"
          >
            Clear search
          </button>
        )}
      </div>

      {/* Desktop directory table */}
      <div className={`hidden overflow-hidden rounded-2xl border shadow-sm shadow-slate-200/20 md:block dark:shadow-none ${colors.panel}`}>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] text-left">
            <thead>
              <tr className={isDark ? "bg-slate-900" : "bg-slate-50"}>
                {["Student", "Course", "Year", "Phone", "Actions"].map(
                  (heading) => (
                    <th
                      key={heading}
                      className={`px-5 py-3.5 text-[11px] font-semibold uppercase tracking-wider ${colors.muted} ${heading === "Actions" ? "text-right" : ""}`}
                    >
                      {heading}
                    </th>
                  )
                )}
              </tr>
            </thead>

            <tbody>
              {currentStudents.length > 0 ? (
                currentStudents.map((student) => {
                  const id = getStudentId(student);

                  return (
                    <tr
                      key={id ?? student.email}
                      className={`border-t transition-colors ${colors.border} ${colors.row}`}
                    >
                      <td className="px-5 py-4">
                        <div className="flex min-w-56 items-center gap-3">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-sm font-semibold text-indigo-700 dark:bg-indigo-500/10 dark:text-indigo-300">
                            {student.name?.charAt(0)?.toUpperCase() || "S"}
                          </div>
                          <div className="min-w-0">
                            <p className={`truncate text-sm font-semibold ${colors.heading}`}>
                              {student.name || "Unnamed student"}
                            </p>
                            <p className={`mt-1 flex items-center gap-1.5 truncate text-xs ${colors.muted}`}>
                              <Mail size={12} />
                              {student.email || "No email provided"}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-5 py-4">
                        <span className="inline-flex max-w-48 items-center gap-1.5 rounded-lg bg-indigo-50 px-2.5 py-1.5 text-xs font-medium text-indigo-700 dark:bg-indigo-500/10 dark:text-indigo-300">
                          <BookOpen size={13} />
                          <span className="truncate">
                            {student.course || "Not assigned"}
                          </span>
                        </span>
                      </td>

                      <td className={`px-5 py-4 text-sm ${colors.subtle}`}>
                        {student.year || "—"}
                      </td>

                      <td className={`px-5 py-4 text-sm ${colors.subtle}`}>
                        {student.phone || "—"}
                      </td>

                      <td className="px-5 py-4">
                        <div className="flex justify-end gap-1.5">
                          <button
                            type="button"
                            title="View student"
                            aria-label={`View ${student.name || "student"}`}
                            onClick={() => setSelectedStudent(student)}
                            className={`${iconButton} text-slate-500 hover:bg-indigo-50 hover:text-indigo-600 dark:hover:bg-indigo-500/10 dark:hover:text-indigo-300`}
                          >
                            <Eye size={16} />
                          </button>

                          <button
                            type="button"
                            title="Edit student"
                            aria-label={`Edit ${student.name || "student"}`}
                            onClick={() => setEditingStudent(student)}
                            className={`${iconButton} text-slate-500 hover:bg-amber-50 hover:text-amber-600 dark:hover:bg-amber-500/10 dark:hover:text-amber-300`}
                          >
                            <Pencil size={15} />
                          </button>

                          <button
                            type="button"
                            title="Delete student"
                            aria-label={`Delete ${student.name || "student"}`}
                            disabled={deletingId === id}
                            onClick={() => deleteStudent(student)}
                            className={`${iconButton} text-slate-500 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10 dark:hover:text-rose-300`}
                          >
                            {deletingId === id ? (
                              <RefreshCw size={15} className="animate-spin" />
                            ) : (
                              <Trash2 size={15} />
                            )}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={5} className="px-6 py-16 text-center">
                    <EmptyState
                      isDark={isDark}
                      search={search}
                      onClear={clearSearch}
                    />
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Mobile student cards */}
      <div className="space-y-3 md:hidden">
        {currentStudents.length > 0 ? (
          currentStudents.map((student) => {
            const id = getStudentId(student);

            return (
              <article
                key={id ?? student.email}
                className={`rounded-2xl border p-4 shadow-sm shadow-slate-200/20 dark:shadow-none ${colors.panel}`}
              >
                <div className="flex items-start gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-base font-semibold text-indigo-700 dark:bg-indigo-500/10 dark:text-indigo-300">
                    {student.name?.charAt(0)?.toUpperCase() || "S"}
                  </div>

                  <div className="min-w-0 flex-1">
                    <h3 className={`break-words text-sm font-semibold ${colors.heading}`}>
                      {student.name || "Unnamed student"}
                    </h3>
                    <p className={`mt-1 break-all text-xs ${colors.muted}`}>
                      {student.email || "No email provided"}
                    </p>
                    <span className="mt-2 inline-flex max-w-full items-center gap-1.5 rounded-lg bg-indigo-50 px-2.5 py-1.5 text-xs font-medium text-indigo-700 dark:bg-indigo-500/10 dark:text-indigo-300">
                      <BookOpen size={13} />
                      <span className="break-words">
                        {student.course || "Not assigned"}
                      </span>
                    </span>
                  </div>
                </div>

                <div className={`mt-4 grid grid-cols-2 gap-3 border-t pt-3 ${colors.border}`}>
                  <div>
                    <p className={`text-xs ${colors.muted}`}>Academic year</p>
                    <p className={`mt-1 text-sm font-medium ${colors.subtle}`}>
                      {student.year || "—"}
                    </p>
                  </div>
                  <div>
                    <p className={`text-xs ${colors.muted}`}>Phone</p>
                    <p className={`mt-1 break-words text-sm font-medium ${colors.subtle}`}>
                      {student.phone || "—"}
                    </p>
                  </div>
                </div>

                <div className="mt-4 flex gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedStudent(student)}
                    className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-indigo-50 px-3 py-2.5 text-sm font-semibold text-indigo-700 dark:bg-indigo-500/10 dark:text-indigo-300"
                  >
                    <Eye size={15} />
                    View
                  </button>

                  <button
                    type="button"
                    onClick={() => setEditingStudent(student)}
                    className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-slate-100 px-3 py-2.5 text-sm font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  >
                    <Pencil size={15} />
                    Edit
                  </button>

                  <button
                    type="button"
                    disabled={deletingId === id}
                    onClick={() => deleteStudent(student)}
                    aria-label={`Delete ${student.name || "student"}`}
                    className="inline-flex items-center justify-center rounded-xl bg-rose-50 px-3.5 py-2.5 text-rose-600 disabled:opacity-40 dark:bg-rose-500/10 dark:text-rose-300"
                  >
                    {deletingId === id ? (
                      <RefreshCw size={15} className="animate-spin" />
                    ) : (
                      <Trash2 size={15} />
                    )}
                  </button>
                </div>
              </article>
            );
          })
        ) : (
          <div className={`rounded-2xl border p-8 text-center ${colors.panel}`}>
            <EmptyState
              isDark={isDark}
              search={search}
              onClear={clearSearch}
            />
          </div>
        )}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className={`flex flex-col items-center justify-between gap-3 rounded-2xl border p-4 sm:flex-row ${colors.panel}`}>
          <p className={`text-sm ${colors.muted}`}>
            Page{" "}
            <span className={`font-semibold ${colors.heading}`}>
              {safePage}
            </span>{" "}
            of{" "}
            <span className={`font-semibold ${colors.heading}`}>
              {totalPages}
            </span>
          </p>

          <div className="flex flex-wrap items-center justify-center gap-1.5">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setCurrentPage(safePage - 1)}
              aria-label="Previous page"
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-40 ${colors.border} ${colors.subtle} hover:bg-slate-500/10`}
            >
              <ChevronLeft size={15} />
              Previous
            </button>

            {pageItems.map((page) =>
              typeof page === "string" ? (
                <span key={page} className={`px-1 text-sm ${colors.muted}`}>
                  …
                </span>
              ) : (
                <button
                  key={page}
                  type="button"
                  onClick={() => setCurrentPage(page)}
                  aria-label={`Page ${page}`}
                  aria-current={safePage === page ? "page" : undefined}
                  className={`h-9 min-w-9 rounded-lg px-2.5 text-xs font-semibold transition ${
                    safePage === page
                      ? "bg-indigo-600 text-white shadow-sm"
                      : `${colors.subtle} hover:bg-slate-500/10`
                  }`}
                >
                  {page}
                </button>
              )
            )}

            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setCurrentPage(safePage + 1)}
              aria-label="Next page"
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-40 ${colors.border} ${colors.subtle} hover:bg-slate-500/10`}
            >
              Next
              <ChevronRight size={15} />
            </button>
          </div>
        </div>
      )}

      {/* Student details modal */}
      {selectedStudent && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-slate-950/65 p-4 backdrop-blur-sm"
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              setSelectedStudent(null);
            }
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="student-detail-title"
            className={`my-auto w-full max-w-lg overflow-hidden rounded-2xl border shadow-2xl ${colors.panel}`}
          >
            <div className={`flex items-start justify-between gap-4 border-b p-5 sm:p-6 ${colors.border}`}>
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/10 dark:text-indigo-400">
                  <UserRound size={23} />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                    Student profile
                  </p>
                  <h2
                    id="student-detail-title"
                    className={`mt-1 break-words text-lg font-semibold ${colors.heading}`}
                  >
                    {selectedStudent.name || "Unnamed student"}
                  </h2>
                  <p className={`mt-0.5 break-all text-xs ${colors.muted}`}>
                    {selectedStudent.email || "No email provided"}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setSelectedStudent(null)}
                aria-label="Close student details"
                className={`rounded-lg p-2 transition hover:bg-slate-500/10 ${colors.muted}`}
              >
                <X size={18} />
              </button>
            </div>

            <div className="space-y-3 p-5 sm:p-6">
              <DetailRow
                icon={<BookOpen size={17} />}
                label="Course"
                value={selectedStudent.course || "Not assigned"}
                colors={colors}
              />
              <DetailRow
                icon={<CalendarDays size={17} />}
                label="Academic year"
                value={selectedStudent.year || "Not specified"}
                colors={colors}
              />
              <DetailRow
                icon={<Phone size={17} />}
                label="Phone number"
                value={selectedStudent.phone || "Not provided"}
                colors={colors}
              />
              {selectedStudent.address && (
                <DetailRow
                  icon={<MapPin size={17} />}
                  label="Address"
                  value={selectedStudent.address}
                  colors={colors}
                />
              )}
            </div>

            <div className={`flex flex-col gap-2 border-t p-5 sm:flex-row sm:justify-end ${colors.border}`}>
              <button
                type="button"
                onClick={() => {
                  setSelectedStudent(null);
                  setEditingStudent(selectedStudent);
                }}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700"
              >
                <Pencil size={15} />
                Edit student
                <ArrowUpRight size={14} />
              </button>

              <button
                type="button"
                onClick={() => setSelectedStudent(null)}
                className={`rounded-xl border px-4 py-2.5 text-sm font-semibold transition hover:bg-slate-500/10 ${colors.border} ${colors.subtle}`}
              >
                Close
              </button>
            </div>
          </section>
        </div>
      )}
    </section>
  );
}

function EmptyState({ isDark, search, onClear }) {
  return (
    <div className="mx-auto flex max-w-sm flex-col items-center">
      <div
        className={`mb-4 flex h-12 w-12 items-center justify-center rounded-xl ${
          isDark ? "bg-slate-800" : "bg-slate-100"
        }`}
      >
        <Filter size={21} className="text-slate-400" />
      </div>
      <h3 className={`text-sm font-semibold ${isDark ? "text-slate-100" : "text-slate-900"}`}>
        {search ? "No matching students" : "No student records yet"}
      </h3>
      <p className={`mt-1.5 text-sm ${isDark ? "text-slate-400" : "text-slate-500"}`}>
        {search
          ? "Try another search term or clear your search."
          : "New student records will appear here once added."}
      </p>
      {search && (
        <button
          type="button"
          onClick={onClear}
          className="mt-3 text-sm font-semibold text-indigo-600 hover:text-indigo-700 dark:text-indigo-400"
        >
          Clear search
        </button>
      )}
    </div>
  );
}

function DetailRow({ icon, label, value, colors }) {
  return (
    <div className={`flex items-start gap-3 rounded-xl p-3.5 ${colors.soft}`}>
      <div className="mt-0.5 shrink-0 text-indigo-600 dark:text-indigo-400">
        {icon}
      </div>
      <div className="min-w-0">
        <p className={`text-xs ${colors.muted}`}>{label}</p>
        <p className={`mt-1 break-words text-sm font-medium ${colors.heading}`}>
          {value}
        </p>
      </div>
    </div>
  );
}

export default StudentList;