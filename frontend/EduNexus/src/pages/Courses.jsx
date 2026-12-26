
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  BookOpen,
  Search,
  Plus,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  GraduationCap,
  ArrowUpRight,
  X,
  LibraryBig,
} from "lucide-react";

import API from "../api";
import { useTheme } from "../context/ThemeContext";

function Courses() {
  const { darkMode } = useTheme();

  const [courses, setCourses] = useState([]);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [searchTerm, setSearchTerm] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const surface = darkMode
    ? "border-slate-800 bg-slate-900"
    : "border-slate-200 bg-white";

  const heading = darkMode ? "text-slate-100" : "text-slate-900";
  const muted = darkMode ? "text-slate-400" : "text-slate-500";

  const inputClass = `w-full rounded-xl border px-4 py-3 text-sm outline-none transition duration-200 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 disabled:cursor-not-allowed disabled:opacity-60 ${
    darkMode
      ? "border-slate-700 bg-slate-950 text-slate-100 placeholder:text-slate-500"
      : "border-slate-200 bg-white text-slate-800 placeholder:text-slate-400"
  }`;

  const fetchCourses = useCallback(async () => {
    const response = await API.get("/courses");

    setCourses(
      Array.isArray(response.data?.data)
        ? response.data.data
        : []
    );
  }, []);

  const loadCourses = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      await fetchCourses();
    } catch (err) {
      console.error("Failed to fetch courses:", err);

      setError(
        err.response?.data?.message ||
          "Unable to load courses. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }, [fetchCourses]);

  useEffect(() => {
    let cancelled = false;

    const initialize = async () => {
      await Promise.resolve();

      if (!cancelled) {
        loadCourses();
      }
    };

    initialize();

    return () => {
      cancelled = true;
    };
  }, [loadCourses]);

  const filteredCourses = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();

    if (!query) return courses;

    return courses.filter((course) => {
      const courseName = String(course.name || "").toLowerCase();
      const courseDescription = String(course.description || "").toLowerCase();
      const courseId = String(course.id ?? "").toLowerCase();

      return (
        courseName.includes(query) ||
        courseDescription.includes(query) ||
        courseId.includes(query)
      );
    });
  }, [courses, searchTerm]);

  const handleSubmit = async (event) => {
    event.preventDefault();

    setError("");
    setSuccess("");

    const trimmedName = name.trim();
    const trimmedDescription = description.trim();

    if (!trimmedName) {
      setError("Please enter a course name.");
      return;
    }

    setSaving(true);

    try {
      await API.post("/courses", {
        name: trimmedName,
        description: trimmedDescription,
      });

      setName("");
      setDescription("");
      setSuccess("Course added successfully.");

      await fetchCourses();
    } catch (err) {
      console.error("Failed to add course:", err);

      setError(
        err.response?.data?.message ||
          "Unable to add the course. Please try again."
      );
    } finally {
      setSaving(false);
    }
  };

  const clearForm = () => {
    setName("");
    setDescription("");
    setError("");
    setSuccess("");
  };

  const clearSearch = () => {
    setSearchTerm("");
  };

  const statCards = [
    {
      label: "Total courses",
      value: courses.length,
      description: "In the academic catalog",
      icon: BookOpen,
      iconStyle: darkMode
        ? "bg-indigo-400/10 text-indigo-300"
        : "bg-indigo-50 text-indigo-600",
    },
    {
      label: "Search results",
      value: filteredCourses.length,
      description: "Matching your search",
      icon: Search,
      iconStyle: darkMode
        ? "bg-teal-400/10 text-teal-300"
        : "bg-teal-50 text-teal-700",
    },
    {
      label: "Catalog status",
      value: loading ? "Loading" : error ? "Attention" : "Available",
      description: loading
        ? "Retrieving course information"
        : error
          ? "Check your connection"
          : "Course data loaded",
      icon: loading ? RefreshCw : error ? AlertCircle : CheckCircle2,
      iconStyle: error
        ? darkMode
          ? "bg-amber-400/10 text-amber-300"
          : "bg-amber-50 text-amber-700"
        : darkMode
          ? "bg-emerald-400/10 text-emerald-300"
          : "bg-emerald-50 text-emerald-700",
    },
  ];

  return (
    <main className="min-h-full px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <div className="mx-auto max-w-[1440px] space-y-6">
        {/* Page heading */}
        <header className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div>
            <div className={`mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider ${muted}`}>
              <span>Academics</span>
              <span className="text-slate-400">/</span>
              <span className="text-indigo-500">Courses</span>
            </div>

            <h1 className={`text-2xl font-bold tracking-tight sm:text-3xl ${heading}`}>
              Course management
            </h1>

            <p className={`mt-2 max-w-2xl text-sm leading-6 ${muted}`}>
              Maintain your academic catalog and organize course information
              through a centralized workspace.
            </p>
          </div>

          <button
            type="button"
            onClick={loadCourses}
            disabled={loading}
            className={`inline-flex items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition hover:border-indigo-400 hover:text-indigo-500 disabled:cursor-not-allowed disabled:opacity-50 ${
              darkMode
                ? "border-slate-700 bg-slate-900 text-slate-300"
                : "border-slate-200 bg-white text-slate-700"
            }`}
          >
            <RefreshCw
              size={16}
              className={loading ? "animate-spin" : ""}
            />
            {loading ? "Refreshing..." : "Refresh"}
          </button>
        </header>

        {/* Overview */}
        <section
          aria-label="Course overview"
          className="grid grid-cols-1 gap-4 sm:grid-cols-3"
        >
          {statCards.map((stat) => {
            const Icon = stat.icon;

            return (
              <article
                key={stat.label}
                className={`rounded-2xl border p-5 shadow-sm transition-shadow hover:shadow-md ${surface}`}
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className={`text-sm font-medium ${muted}`}>
                      {stat.label}
                    </p>

                    <p className={`mt-3 text-3xl font-bold tracking-tight tabular-nums ${heading}`}>
                      {typeof stat.value === "number"
                        ? stat.value.toLocaleString("en-IN")
                        : stat.value}
                    </p>

                    <p className={`mt-1 text-xs ${muted}`}>
                      {stat.description}
                    </p>
                  </div>

                  <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${stat.iconStyle}`}>
                    <Icon
                      size={21}
                      className={loading && stat.label === "Catalog status" ? "animate-spin" : ""}
                    />
                  </div>
                </div>
              </article>
            );
          })}
        </section>

        {/* Feedback */}
        {error && (
          <div
            role="alert"
            className={`flex flex-col justify-between gap-3 rounded-xl border p-4 text-sm sm:flex-row sm:items-center ${
              darkMode
                ? "border-rose-900 bg-rose-950/40 text-rose-300"
                : "border-rose-200 bg-rose-50 text-rose-800"
            }`}
          >
            <span className="flex items-center gap-2">
              <AlertCircle size={17} className="shrink-0" />
              {error}
            </span>

            <button
              type="button"
              onClick={loadCourses}
              className="shrink-0 font-semibold underline underline-offset-4"
            >
              Try again
            </button>
          </div>
        )}

        {success && (
          <div
            role="status"
            className={`flex items-center gap-2 rounded-xl border p-4 text-sm ${
              darkMode
                ? "border-emerald-900 bg-emerald-950/40 text-emerald-300"
                : "border-emerald-200 bg-emerald-50 text-emerald-800"
            }`}
          >
            <CheckCircle2 size={17} />
            {success}
          </div>
        )}

        {/* Create course */}
        <section className={`overflow-hidden rounded-2xl border shadow-sm ${surface}`}>
          <div className={`flex items-center gap-3 border-b px-5 py-5 sm:px-6 ${
            darkMode ? "border-slate-800" : "border-slate-100"
          }`}>
            <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${
              darkMode
                ? "bg-indigo-400/10 text-indigo-300"
                : "bg-indigo-50 text-indigo-600"
            }`}>
              <Plus size={20} />
            </div>

            <div>
              <h2 className={`font-semibold ${heading}`}>
                Add a course
              </h2>

              <p className={`mt-0.5 text-xs ${muted}`}>
                Create a new entry in your academic catalog.
              </p>
            </div>
          </div>

          <form
            onSubmit={handleSubmit}
            className="grid gap-5 p-5 sm:p-6 md:grid-cols-2"
          >
            <div>
              <label
                htmlFor="course-name"
                className={`mb-2 block text-sm font-semibold ${heading}`}
              >
                Course name <span className="text-rose-500">*</span>
              </label>

              <input
                id="course-name"
                type="text"
                placeholder="e.g. Computer Science"
                className={inputClass}
                value={name}
                onChange={(event) => {
                  setName(event.target.value);
                  setError("");
                  setSuccess("");
                }}
                maxLength={150}
                required
                disabled={saving}
              />

              <p className={`mt-1.5 text-xs ${muted}`}>
                Maximum 150 characters
              </p>
            </div>

            <div>
              <label
                htmlFor="course-description"
                className={`mb-2 block text-sm font-semibold ${heading}`}
              >
                Description
              </label>

              <input
                id="course-description"
                type="text"
                placeholder="A short course description"
                className={inputClass}
                value={description}
                onChange={(event) => {
                  setDescription(event.target.value);
                  setError("");
                  setSuccess("");
                }}
                maxLength={500}
                disabled={saving}
              />

              <p className={`mt-1.5 text-xs ${muted}`}>
                Maximum 500 characters
              </p>
            </div>

            <div className="flex flex-col-reverse gap-3 md:col-span-2 md:flex-row md:justify-end">
              <button
                type="button"
                onClick={clearForm}
                disabled={saving}
                className={`inline-flex items-center justify-center gap-2 rounded-xl border px-5 py-2.5 text-sm font-semibold transition hover:bg-slate-500/5 disabled:opacity-50 ${
                  darkMode
                    ? "border-slate-700 text-slate-300"
                    : "border-slate-200 text-slate-700"
                }`}
              >
                <X size={16} />
                Clear form
              </button>

              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 focus:outline-none focus:ring-4 focus:ring-indigo-500/20 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {saving ? (
                  <RefreshCw size={16} className="animate-spin" />
                ) : (
                  <Plus size={17} />
                )}

                {saving ? "Creating course..." : "Add course"}
              </button>
            </div>
          </form>
        </section>

        {/* Course catalog */}
        <section className={`overflow-hidden rounded-2xl border shadow-sm ${surface}`}>
          <div className={`flex flex-col justify-between gap-4 border-b p-5 sm:flex-row sm:items-center sm:px-6 ${
            darkMode ? "border-slate-800" : "border-slate-100"
          }`}>
            <div>
              <div className="flex items-center gap-2">
                <LibraryBig size={18} className="text-indigo-500" />

                <h2 className={`font-semibold ${heading}`}>
                  Course catalog
                </h2>
              </div>

              <p className={`mt-1 text-sm ${muted}`}>
                Browse the courses currently available in EduNexus.
              </p>
            </div>

            <div className="relative w-full sm:max-w-sm">
              <Search
                size={17}
                className={`pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 ${muted}`}
              />

              <input
                id="course-search"
                type="search"
                aria-label="Search courses"
                placeholder="Search name, description or ID..."
                className={`${inputClass} pl-10 pr-10`}
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
              />

              {searchTerm && (
                <button
                  type="button"
                  onClick={clearSearch}
                  aria-label="Clear search"
                  className={`absolute right-3 top-1/2 -translate-y-1/2 ${muted} transition hover:text-indigo-500`}
                >
                  <X size={16} />
                </button>
              )}
            </div>
          </div>

          {/* Loading */}
          {loading ? (
            <div className={`flex flex-col items-center justify-center px-6 py-20 ${muted}`}>
              <RefreshCw size={25} className="mb-4 animate-spin text-indigo-500" />
              <p className="text-sm font-medium">
                Loading courses...
              </p>
            </div>
          ) : error && courses.length === 0 ? (
            /* Error */
            <div className="px-6 py-16 text-center">
              <AlertCircle size={30} className="mx-auto text-rose-500" />

              <h3 className={`mt-4 font-semibold ${heading}`}>
                Could not load courses
              </h3>

              <p className={`mt-2 text-sm ${muted}`}>
                {error}
              </p>

              <button
                type="button"
                onClick={loadCourses}
                className="mt-5 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700"
              >
                Try again
              </button>
            </div>
          ) : courses.length === 0 ? (
            /* Empty catalog */
            <div className="px-6 py-16 text-center sm:py-20">
              <div className={`mx-auto flex h-14 w-14 items-center justify-center rounded-2xl ${
                darkMode
                  ? "bg-slate-800 text-slate-300"
                  : "bg-slate-100 text-slate-500"
              }`}>
                <GraduationCap size={27} />
              </div>

              <h3 className={`mt-5 text-lg font-semibold ${heading}`}>
                Your academic catalog starts here
              </h3>

              <p className={`mx-auto mt-2 max-w-md text-sm leading-6 ${muted}`}>
                There are no courses in the catalog yet. Use the form above
                to add your first course.
              </p>
            </div>
          ) : filteredCourses.length === 0 ? (
            /* No search matches */
            <div className="px-6 py-16 text-center">
              <div className={`mx-auto flex h-12 w-12 items-center justify-center rounded-xl ${
                darkMode
                  ? "bg-slate-800 text-slate-400"
                  : "bg-slate-100 text-slate-500"
              }`}>
                <Search size={21} />
              </div>

              <h3 className={`mt-4 font-semibold ${heading}`}>
                No matching courses
              </h3>

              <p className={`mt-2 text-sm ${muted}`}>
                Try a different name, description, or course ID.
              </p>

              <button
                type="button"
                onClick={clearSearch}
                className="mt-4 text-sm font-semibold text-indigo-600 transition hover:text-indigo-700 dark:text-indigo-400"
              >
                Clear search
              </button>
            </div>
          ) : (
            /* Course cards */
            <div className="grid grid-cols-1 gap-4 p-4 sm:grid-cols-2 sm:p-5 xl:grid-cols-3">
              {filteredCourses.map((course) => {
                const initial =
                  String(course.name || "C").trim().charAt(0).toUpperCase() || "C";

                return (
                  <article
                    key={course.id}
                    className={`group rounded-xl border p-5 transition duration-200 hover:-translate-y-0.5 hover:shadow-md ${
                      darkMode
                        ? "border-slate-800 bg-slate-950/40 hover:border-indigo-500/40"
                        : "border-slate-200 bg-white hover:border-indigo-200"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className={`flex h-12 w-12 items-center justify-center rounded-xl text-lg font-bold ${
                        darkMode
                          ? "bg-indigo-400/10 text-indigo-300"
                          : "bg-indigo-50 text-indigo-700"
                      }`}>
                        {initial}
                      </div>

                      <span className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${
                        darkMode
                          ? "bg-slate-800 text-slate-300"
                          : "bg-slate-100 text-slate-600"
                      }`}>
                        {course.id != null ? `#${course.id}` : "Course"}
                      </span>
                    </div>

                    <h3 className={`mt-5 break-words text-base font-bold tracking-tight transition group-hover:text-indigo-500 ${heading}`}>
                      {course.name || "Untitled course"}
                    </h3>

                    <p className={`mt-2 min-h-12 break-words text-sm leading-6 ${
                      course.description ? muted : `${muted} italic`
                    }`}>
                      {course.description || "No description provided yet."}
                    </p>

                    <div className={`mt-5 flex items-center justify-between border-t pt-4 text-xs ${
                      darkMode
                        ? "border-slate-800 text-slate-500"
                        : "border-slate-100 text-slate-400"
                    }`}>
                      <span className="flex items-center gap-2 font-medium">
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                        In course catalog
                      </span>

                      <ArrowUpRight size={15} />
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          <footer className={`flex flex-col gap-1 border-t px-5 py-4 text-xs sm:flex-row sm:items-center sm:justify-between ${
            darkMode
              ? "border-slate-800 text-slate-500"
              : "border-slate-100 text-slate-400"
          }`}>
            <span>EduNexus · Academic course catalog</span>
            <span>
              Showing {filteredCourses.length} of {courses.length} courses
            </span>
          </footer>
        </section>

        <p className={`text-center text-xs ${muted}`}>
          EduNexus · Administrative workspace
        </p>
      </div>
    </main>
  );
}

export default Courses;