
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Users,
  UserPlus,
  Search,
  RefreshCw,
  Pencil,
  Trash2,
  X,
  Check,
  AlertCircle,
  CheckCircle2,
  Building2,
  Mail,
  Phone,
  ChevronDown,
  BriefcaseBusiness,
  UserRound,
} from "lucide-react";

import API from "../api";
import { useTheme } from "../context/ThemeContext";

const emptyForm = {
  name: "",
  email: "",
  employee_code: "",
  phone: "",
  department: "",
  designation: "",
  status: "active",
};

const inputBase =
  "w-full rounded-xl border px-4 py-3 text-sm outline-none transition duration-200 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 disabled:cursor-not-allowed disabled:opacity-60";

function Faculty() {
  const { darkMode } = useTheme();

  const [faculty, setFaculty] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [search, setSearch] = useState("");
  const [departmentFilter, setDepartmentFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);

  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  const surface = darkMode
    ? "border-slate-800 bg-slate-900"
    : "border-slate-200 bg-white";

  const heading = darkMode ? "text-slate-100" : "text-slate-900";
  const muted = darkMode ? "text-slate-400" : "text-slate-500";

  const fieldStyle = darkMode
    ? "border-slate-700 bg-slate-950 text-slate-100 placeholder:text-slate-500"
    : "border-slate-200 bg-white text-slate-800 placeholder:text-slate-400";

  const loadFaculty = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await API.get("/faculty");

      setFaculty(
        Array.isArray(response.data?.data)
          ? response.data.data
          : []
      );
    } catch (err) {
      console.error("Failed to load faculty:", err);

      setError(
        err.response?.data?.message ||
          "Unable to load faculty. Please check your connection and try again."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    const initialize = async () => {
      await Promise.resolve();

      if (!cancelled) {
        loadFaculty();
      }
    };

    initialize();

    return () => {
      cancelled = true;
    };
  }, [loadFaculty]);

  const departments = useMemo(() => {
    return [
      ...new Set(
        faculty
          .map((person) => person.department)
          .filter(Boolean)
      ),
    ].sort((a, b) => a.localeCompare(b));
  }, [faculty]);

  const filteredFaculty = useMemo(() => {
    const term = search.trim().toLowerCase();

    return faculty.filter((person) => {
      const searchableFields = [
        person.name,
        person.email,
        person.employee_code,
        person.phone,
        person.department,
        person.designation,
      ];

      const matchesSearch =
        !term ||
        searchableFields.some((value) =>
          String(value || "").toLowerCase().includes(term)
        );

      const matchesDepartment =
        departmentFilter === "all" ||
        person.department === departmentFilter;

      const matchesStatus =
        statusFilter === "all" ||
        person.status === statusFilter;

      return (
        matchesSearch &&
        matchesDepartment &&
        matchesStatus
      );
    });
  }, [faculty, search, departmentFilter, statusFilter]);

  const activeCount = faculty.filter(
    (person) => person.status === "active"
  ).length;

  const inactiveCount = faculty.length - activeCount;

  const initials = (name) => {
    return String(name || "Faculty")
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() || "")
      .join("");
  };

  const openAddForm = () => {
    setEditingId(null);
    setForm({ ...emptyForm });
    setError("");
    setNotice("");
    setShowForm(true);
  };

  const openEditForm = (person) => {
    setEditingId(person.id);

    setForm({
      name: person.name || "",
      email: person.email || "",
      employee_code: person.employee_code || "",
      phone: person.phone || "",
      department: person.department || "",
      designation: person.designation || "",
      status: person.status || "active",
    });

    setError("");
    setNotice("");
    setShowForm(true);
  };

  const closeForm = () => {
    if (saving) return;

    setShowForm(false);
    setEditingId(null);
    setForm({ ...emptyForm });
    setError("");
  };

  const updateField = (event) => {
    const { name, value } = event.target;

    setForm((current) => ({
      ...current,
      [name]: value,
    }));

    setError("");
    setNotice("");
  };

  const saveFaculty = async (event) => {
    event.preventDefault();

    setSaving(true);
    setError("");
    setNotice("");

    const payload = {
      ...form,
      name: form.name.trim(),
      email: form.email.trim().toLowerCase(),
      employee_code: form.employee_code.trim() || null,
      phone: form.phone.trim() || null,
      department: form.department.trim() || null,
      designation: form.designation.trim() || null,
    };

    try {
      if (editingId) {
        await API.put(`/faculty/${editingId}`, payload);
        setNotice("Faculty member updated successfully.");
      } else {
        await API.post("/faculty", payload);
        setNotice("Faculty member added successfully.");
      }

      setShowForm(false);
      setEditingId(null);
      setForm({ ...emptyForm });

      await loadFaculty();
    } catch (err) {
      console.error("Failed to save faculty:", err);

      setError(
        err.response?.data?.message ||
          "Unable to save faculty details. Please try again."
      );
    } finally {
      setSaving(false);
    }
  };

  const deleteFaculty = async (person) => {
    const confirmed = window.confirm(
      `Delete ${person.name} from the faculty directory? This action cannot be undone.`
    );

    if (!confirmed) return;

    setDeletingId(person.id);
    setError("");
    setNotice("");

    try {
      await API.delete(`/faculty/${person.id}`);

      setNotice(
        `${person.name} was removed from the faculty directory.`
      );

      await loadFaculty();
    } catch (err) {
      console.error("Failed to delete faculty:", err);

      setError(
        err.response?.data?.message ||
          "Unable to delete this faculty member. Please try again."
      );
    } finally {
      setDeletingId(null);
    }
  };

  const clearFilters = () => {
    setSearch("");
    setDepartmentFilter("all");
    setStatusFilter("all");
  };

  const hasActiveFilters =
    search.trim() ||
    departmentFilter !== "all" ||
    statusFilter !== "all";

  const stats = [
    {
      label: "Total faculty",
      value: faculty.length,
      description: "Staff directory",
      icon: Users,
      iconStyle: darkMode
        ? "bg-indigo-400/10 text-indigo-300"
        : "bg-indigo-50 text-indigo-600",
    },
    {
      label: "Active members",
      value: activeCount,
      description: "Currently active",
      icon: CheckCircle2,
      iconStyle: darkMode
        ? "bg-emerald-400/10 text-emerald-300"
        : "bg-emerald-50 text-emerald-700",
    },
    {
      label: "Inactive members",
      value: inactiveCount,
      description: "Currently inactive",
      icon: AlertCircle,
      iconStyle: darkMode
        ? "bg-amber-400/10 text-amber-300"
        : "bg-amber-50 text-amber-700",
    },
  ];

  const statusBadge = (status) => {
    if (status === "active") {
      return darkMode
        ? "bg-emerald-400/10 text-emerald-300"
        : "bg-emerald-50 text-emerald-700";
    }

    return darkMode
      ? "bg-slate-800 text-slate-300"
      : "bg-slate-100 text-slate-600";
  };

  return (
    <main className="min-h-full px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <div className="mx-auto max-w-[1440px] space-y-6">

        {/* Page heading */}
        <header className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div>
            <div className={`mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider ${muted}`}>
              <span>Administration</span>
              <span className="text-slate-400">/</span>
              <span className="text-indigo-500">Faculty</span>
            </div>

            <h1 className={`text-2xl font-bold tracking-tight sm:text-3xl ${heading}`}>
              Faculty management
            </h1>

            <p className={`mt-2 max-w-2xl text-sm leading-6 ${muted}`}>
              Manage staff profiles, departments, designations, and
              employment status from one centralized directory.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={loadFaculty}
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

            <button
              type="button"
              onClick={openAddForm}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 focus:outline-none focus:ring-4 focus:ring-indigo-500/20"
            >
              <UserPlus size={17} />
              Add faculty
            </button>
          </div>
        </header>

        {/* Feedback */}
        {error && !showForm && (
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
              onClick={loadFaculty}
              className="shrink-0 font-semibold underline underline-offset-4"
            >
              Try again
            </button>
          </div>
        )}

        {notice && (
          <div
            role="status"
            className={`flex items-center gap-2 rounded-xl border p-4 text-sm ${
              darkMode
                ? "border-emerald-900 bg-emerald-950/40 text-emerald-300"
                : "border-emerald-200 bg-emerald-50 text-emerald-800"
            }`}
          >
            <CheckCircle2 size={17} />
            {notice}
          </div>
        )}

        {/* Overview cards */}
        <section
          aria-label="Faculty overview"
          className="grid grid-cols-1 gap-4 sm:grid-cols-3"
        >
          {stats.map((stat) => {
            const Icon = stat.icon;

            return (
              <article
                key={stat.label}
                className={`rounded-2xl border p-5 shadow-sm transition-shadow hover:shadow-md ${surface}`}
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <p className={`text-sm font-medium ${muted}`}>
                      {stat.label}
                    </p>

                    <p className={`mt-3 text-3xl font-bold tracking-tight tabular-nums ${heading}`}>
                      {loading
                        ? "—"
                        : stat.value.toLocaleString("en-IN")}
                    </p>

                    <p className={`mt-1 text-xs ${muted}`}>
                      {stat.description}
                    </p>
                  </div>

                  <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${stat.iconStyle}`}>
                    <Icon size={21} />
                  </div>
                </div>
              </article>
            );
          })}
        </section>

        {/* Faculty directory */}
        <section className={`overflow-hidden rounded-2xl border shadow-sm ${surface}`}>
          <div className={`border-b p-5 sm:p-6 ${darkMode ? "border-slate-800" : "border-slate-100"}`}>
            <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
              <div>
                <h2 className={`font-semibold ${heading}`}>
                  Faculty directory
                </h2>

                <p className={`mt-1 text-sm ${muted}`}>
                  {loading
                    ? "Loading faculty records..."
                    : `${filteredFaculty.length} of ${faculty.length} members`}
                </p>
              </div>

              {/* Search and filters */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 xl:min-w-[680px]">

                <label className="relative sm:col-span-3 xl:col-span-1">
                  <span className="sr-only">Search faculty</span>

                  <Search
                    size={17}
                    className={`pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 ${muted}`}
                  />

                  <input
                    type="search"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Search faculty..."
                    className={`${inputBase} ${fieldStyle} pl-10`}
                  />
                </label>

                <label className="relative">
                  <span className="sr-only">Filter by department</span>

                  <Building2
                    size={16}
                    className={`pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 ${muted}`}
                  />

                  <select
                    value={departmentFilter}
                    onChange={(event) => setDepartmentFilter(event.target.value)}
                    className={`${inputBase} ${fieldStyle} appearance-none pl-10 pr-9`}
                  >
                    <option value="all">All departments</option>

                    {departments.map((department) => (
                      <option key={department} value={department}>
                        {department}
                      </option>
                    ))}
                  </select>

                  <ChevronDown
                    size={15}
                    className={`pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 ${muted}`}
                  />
                </label>

                <label className="relative">
                  <span className="sr-only">Filter by status</span>

                  <CheckCircle2
                    size={16}
                    className={`pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 ${muted}`}
                  />

                  <select
                    value={statusFilter}
                    onChange={(event) => setStatusFilter(event.target.value)}
                    className={`${inputBase} ${fieldStyle} appearance-none pl-10 pr-9`}
                  >
                    <option value="all">All statuses</option>
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                  </select>

                  <ChevronDown
                    size={15}
                    className={`pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 ${muted}`}
                  />
                </label>
              </div>
            </div>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 transition hover:text-indigo-700 dark:text-indigo-400 dark:hover:text-indigo-300"
              >
                Clear all filters
                <X size={13} />
              </button>
            )}
          </div>

          {/* Loading state */}
          {loading ? (
            <div className={`flex flex-col items-center justify-center px-6 py-20 text-center ${muted}`}>
              <RefreshCw size={25} className="mb-4 animate-spin text-indigo-500" />
              <p className="text-sm font-medium">
                Loading faculty directory...
              </p>
            </div>
          ) : error && faculty.length === 0 ? (
            /* Error state */
            <div className="px-6 py-16 text-center">
              <AlertCircle size={30} className="mx-auto text-rose-500" />

              <h3 className={`mt-4 font-semibold ${heading}`}>
                Could not load faculty
              </h3>

              <p className={`mt-2 text-sm ${muted}`}>
                {error}
              </p>

              <button
                type="button"
                onClick={loadFaculty}
                className="mt-5 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700"
              >
                Try again
              </button>
            </div>
          ) : filteredFaculty.length === 0 ? (
            /* Empty state */
            <div className="px-6 py-16 text-center sm:py-20">
              <div className={`mx-auto flex h-14 w-14 items-center justify-center rounded-2xl ${
                darkMode
                  ? "bg-slate-800 text-slate-300"
                  : "bg-slate-100 text-slate-500"
              }`}>
                <Users size={25} />
              </div>

              <h3 className={`mt-5 text-lg font-semibold ${heading}`}>
                {faculty.length === 0
                  ? "Your faculty directory starts here"
                  : "No matching faculty"}
              </h3>

              <p className={`mx-auto mt-2 max-w-md text-sm leading-6 ${muted}`}>
                {faculty.length === 0
                  ? "Add your first faculty profile to organize staff details, departments, and designations."
                  : "Try a different search term or adjust your department and status filters."}
              </p>

              {faculty.length === 0 ? (
                <button
                  type="button"
                  onClick={openAddForm}
                  className="mt-6 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700"
                >
                  <UserPlus size={16} />
                  Add first faculty member
                </button>
              ) : (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="mt-5 text-sm font-semibold text-indigo-600 hover:text-indigo-700 dark:text-indigo-400"
                >
                  Clear filters
                </button>
              )}
            </div>
          ) : (
            <>
              {/* Desktop table */}
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full min-w-[900px] text-left text-sm">
                  <thead className={darkMode ? "bg-slate-950/60" : "bg-slate-50"}>
                    <tr className={`text-xs uppercase tracking-wider ${muted}`}>
                      <th className="px-6 py-4 font-semibold">
                        Faculty member
                      </th>
                      <th className="px-6 py-4 font-semibold">
                        Department
                      </th>
                      <th className="px-6 py-4 font-semibold">
                        Designation
                      </th>
                      <th className="px-6 py-4 font-semibold">
                        Status
                      </th>
                      <th className="px-6 py-4 text-right font-semibold">
                        Actions
                      </th>
                    </tr>
                  </thead>

                  <tbody className={darkMode ? "divide-y divide-slate-800" : "divide-y divide-slate-100"}>
                    {filteredFaculty.map((person) => (
                      <tr
                        key={person.id}
                        className={`transition-colors ${
                          darkMode
                            ? "hover:bg-slate-800/40"
                            : "hover:bg-slate-50"
                        }`}
                      >
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-sm font-bold ${
                              darkMode
                                ? "bg-indigo-400/10 text-indigo-300"
                                : "bg-indigo-50 text-indigo-700"
                            }`}>
                              {initials(person.name)}
                            </div>

                            <div className="min-w-0">
                              <p className={`truncate font-semibold ${heading}`}>
                                {person.name}
                              </p>

                              <p className={`mt-1 flex items-center gap-1.5 truncate text-sm ${muted}`}>
                                <Mail size={13} />
                                {person.email}
                              </p>

                              {person.employee_code && (
                                <p className={`mt-1 text-xs ${muted}`}>
                                  ID: {person.employee_code}
                                </p>
                              )}
                            </div>
                          </div>
                        </td>

                        <td className={`px-6 py-4 ${heading}`}>
                          {person.department || "—"}
                        </td>

                        <td className={`px-6 py-4 ${muted}`}>
                          {person.designation || "—"}
                        </td>

                        <td className="px-6 py-4">
                          <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${statusBadge(person.status)}`}>
                            <span className={`h-1.5 w-1.5 rounded-full ${
                              person.status === "active"
                                ? "bg-emerald-500"
                                : "bg-slate-400"
                            }`} />

                            {person.status === "active" ? "Active" : "Inactive"}
                          </span>
                        </td>

                        <td className="px-6 py-4">
                          <div className="flex justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => openEditForm(person)}
                              aria-label={`Edit ${person.name}`}
                              className={`rounded-lg border p-2.5 transition hover:border-indigo-400 hover:bg-indigo-500/5 hover:text-indigo-500 ${
                                darkMode
                                  ? "border-slate-700 text-slate-300"
                                  : "border-slate-200 text-slate-600"
                              }`}
                            >
                              <Pencil size={15} />
                            </button>

                            <button
                              type="button"
                              disabled={deletingId === person.id}
                              onClick={() => deleteFaculty(person)}
                              aria-label={`Delete ${person.name}`}
                              className="rounded-lg border border-rose-500/20 p-2.5 text-rose-500 transition hover:bg-rose-500/10 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              {deletingId === person.id ? (
                                <RefreshCw size={15} className="animate-spin" />
                              ) : (
                                <Trash2 size={15} />
                              )}
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Mobile cards */}
              <div className="grid grid-cols-1 gap-3 p-4 md:hidden">
                {filteredFaculty.map((person) => (
                  <article
                    key={person.id}
                    className={`rounded-xl border p-4 ${
                      darkMode
                        ? "border-slate-800 bg-slate-950/40"
                        : "border-slate-200 bg-slate-50/70"
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-sm font-bold ${
                        darkMode
                          ? "bg-indigo-400/10 text-indigo-300"
                          : "bg-indigo-50 text-indigo-700"
                      }`}>
                        {initials(person.name)}
                      </div>

                      <div className="min-w-0 flex-1">
                        <p className={`break-words font-semibold ${heading}`}>
                          {person.name}
                        </p>

                        <p className={`mt-1 break-all text-sm ${muted}`}>
                          {person.email}
                        </p>

                        <p className={`mt-2 text-sm ${muted}`}>
                          {person.designation || "Faculty"} ·{" "}
                          {person.department || "No department"}
                        </p>

                        {person.employee_code && (
                          <p className={`mt-1 text-xs ${muted}`}>
                            Employee ID: {person.employee_code}
                          </p>
                        )}

                        {person.phone && (
                          <p className={`mt-2 flex items-center gap-1.5 text-xs ${muted}`}>
                            <Phone size={13} />
                            {person.phone}
                          </p>
                        )}

                        <span className={`mt-3 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${statusBadge(person.status)}`}>
                          <span className={`h-1.5 w-1.5 rounded-full ${
                            person.status === "active"
                              ? "bg-emerald-500"
                              : "bg-slate-400"
                          }`} />

                          {person.status === "active" ? "Active" : "Inactive"}
                        </span>
                      </div>
                    </div>

                    <div className={`mt-4 flex gap-2 border-t pt-3 ${
                      darkMode ? "border-slate-800" : "border-slate-200"
                    }`}>
                      <button
                        type="button"
                        onClick={() => openEditForm(person)}
                        className={`flex flex-1 items-center justify-center gap-2 rounded-lg border px-3 py-2.5 text-sm font-semibold transition hover:border-indigo-400 hover:text-indigo-500 ${
                          darkMode
                            ? "border-slate-700 text-slate-300"
                            : "border-slate-200 text-slate-700"
                        }`}
                      >
                        <Pencil size={14} />
                        Edit
                      </button>

                      <button
                        type="button"
                        disabled={deletingId === person.id}
                        onClick={() => deleteFaculty(person)}
                        className="flex flex-1 items-center justify-center gap-2 rounded-lg border border-rose-500/20 px-3 py-2.5 text-sm font-semibold text-rose-500 transition hover:bg-rose-500/5 disabled:opacity-50"
                      >
                        {deletingId === person.id ? (
                          <RefreshCw size={14} className="animate-spin" />
                        ) : (
                          <Trash2 size={14} />
                        )}
                        {deletingId === person.id ? "Deleting..." : "Delete"}
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            </>
          )}

          {/* Directory footer */}
          <footer className={`flex flex-col gap-1 border-t px-5 py-4 text-xs sm:flex-row sm:items-center sm:justify-between ${
            darkMode
              ? "border-slate-800 text-slate-500"
              : "border-slate-100 text-slate-400"
          }`}>
            <span>EduNexus · Faculty directory</span>
            <span>
              Showing {filteredFaculty.length} of {faculty.length} members
            </span>
          </footer>
        </section>

        <p className={`text-center text-xs ${muted}`}>
          EduNexus · Administrative workspace
        </p>
      </div>

      {/* Add / Edit modal */}
      {showForm && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-950/60 p-4 backdrop-blur-sm sm:items-center sm:p-6"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              closeForm();
            }
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="faculty-form-title"
            className={`my-auto w-full max-w-2xl overflow-hidden rounded-2xl border shadow-2xl ${
              darkMode
                ? "border-slate-700 bg-slate-900"
                : "border-slate-200 bg-white"
            }`}
          >
            {/* Modal heading */}
            <div className={`flex items-start justify-between gap-4 border-b p-5 sm:p-6 ${
              darkMode ? "border-slate-800" : "border-slate-100"
            }`}>
              <div>
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-indigo-500">
                  <Users size={14} />
                  Faculty directory
                </div>

                <h2
                  id="faculty-form-title"
                  className={`mt-2 text-xl font-bold sm:text-2xl ${heading}`}
                >
                  {editingId
                    ? "Edit faculty member"
                    : "Add faculty member"}
                </h2>

                <p className={`mt-1 text-sm ${muted}`}>
                  Name and email are required. Other details are optional.
                </p>
              </div>

              <button
                type="button"
                onClick={closeForm}
                disabled={saving}
                aria-label="Close form"
                className={`rounded-lg p-2 transition hover:bg-slate-500/10 disabled:opacity-50 ${muted}`}
              >
                <X size={20} />
              </button>
            </div>

            {/* Modal body */}
            <div className="p-5 sm:p-6">
              {error && (
                <div
                  role="alert"
                  className={`mb-5 flex items-start gap-2 rounded-xl border px-4 py-3 text-sm ${
                    darkMode
                      ? "border-rose-900 bg-rose-950/40 text-rose-300"
                      : "border-rose-200 bg-rose-50 text-rose-800"
                  }`}
                >
                  <AlertCircle size={16} className="mt-0.5 shrink-0" />
                  <p>{error}</p>
                </div>
              )}

              <form onSubmit={saveFaculty} className="space-y-5">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">

                  <label className="block">
                    <span className={`mb-2 block text-sm font-semibold ${heading}`}>
                      Full name <span className="text-rose-500">*</span>
                    </span>

                    <div className="relative">
                      <UserRound
                        size={16}
                        className={`pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 ${muted}`}
                      />

                      <input
                        required
                        maxLength={100}
                        name="name"
                        value={form.name}
                        onChange={updateField}
                        placeholder="e.g. Dr. Aditi Sharma"
                        className={`${inputBase} ${fieldStyle} pl-10`}
                        disabled={saving}
                      />
                    </div>
                  </label>

                  <label className="block">
                    <span className={`mb-2 block text-sm font-semibold ${heading}`}>
                      Email address <span className="text-rose-500">*</span>
                    </span>

                    <div className="relative">
                      <Mail
                        size={16}
                        className={`pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 ${muted}`}
                      />

                      <input
                        required
                        type="email"
                        maxLength={100}
                        name="email"
                        value={form.email}
                        onChange={updateField}
                        placeholder="faculty@college.edu"
                        className={`${inputBase} ${fieldStyle} pl-10`}
                        disabled={saving}
                      />
                    </div>
                  </label>

                  <label className="block">
                    <span className={`mb-2 block text-sm font-semibold ${heading}`}>
                      Employee ID
                    </span>

                    <input
                      maxLength={50}
                      name="employee_code"
                      value={form.employee_code}
                      onChange={updateField}
                      placeholder="e.g. FAC-001"
                      className={`${inputBase} ${fieldStyle}`}
                      disabled={saving}
                    />
                  </label>

                  <label className="block">
                    <span className={`mb-2 block text-sm font-semibold ${heading}`}>
                      Phone number
                    </span>

                    <div className="relative">
                      <Phone
                        size={16}
                        className={`pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 ${muted}`}
                      />

                      <input
                        type="tel"
                        maxLength={20}
                        name="phone"
                        value={form.phone}
                        onChange={updateField}
                        placeholder="Contact number"
                        className={`${inputBase} ${fieldStyle} pl-10`}
                        disabled={saving}
                      />
                    </div>
                  </label>

                  <label className="block">
                    <span className={`mb-2 block text-sm font-semibold ${heading}`}>
                      Department
                    </span>

                    <div className="relative">
                      <Building2
                        size={16}
                        className={`pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 ${muted}`}
                      />

                      <input
                        maxLength={100}
                        name="department"
                        value={form.department}
                        onChange={updateField}
                        placeholder="e.g. Computer Science"
                        className={`${inputBase} ${fieldStyle} pl-10`}
                        disabled={saving}
                      />
                    </div>
                  </label>

                  <label className="block">
                    <span className={`mb-2 block text-sm font-semibold ${heading}`}>
                      Designation
                    </span>

                    <div className="relative">
                      <BriefcaseBusiness
                        size={16}
                        className={`pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 ${muted}`}
                      />

                      <input
                        maxLength={100}
                        name="designation"
                        value={form.designation}
                        onChange={updateField}
                        placeholder="e.g. Assistant Professor"
                        className={`${inputBase} ${fieldStyle} pl-10`}
                        disabled={saving}
                      />
                    </div>
                  </label>

                  <label className="block sm:col-span-2">
                    <span className={`mb-2 block text-sm font-semibold ${heading}`}>
                      Employment status
                    </span>

                    <select
                      name="status"
                      value={form.status}
                      onChange={updateField}
                      className={`${inputBase} ${fieldStyle}`}
                      disabled={saving}
                    >
                      <option value="active">Active</option>
                      <option value="inactive">Inactive</option>
                    </select>
                  </label>
                </div>

                {/* Modal actions */}
                <div className={`flex flex-col-reverse gap-3 border-t pt-5 sm:flex-row sm:justify-end ${
                  darkMode ? "border-slate-800" : "border-slate-100"
                }`}>
                  <button
                    type="button"
                    onClick={closeForm}
                    disabled={saving}
                    className={`rounded-xl border px-5 py-3 text-sm font-semibold transition hover:bg-slate-500/5 disabled:opacity-50 ${
                      darkMode
                        ? "border-slate-700 text-slate-300"
                        : "border-slate-200 text-slate-700"
                    }`}
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    disabled={saving}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 focus:outline-none focus:ring-4 focus:ring-indigo-500/20 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {saving ? (
                      <RefreshCw size={16} className="animate-spin" />
                    ) : (
                      <Check size={17} />
                    )}

                    {saving
                      ? "Saving..."
                      : editingId
                        ? "Save changes"
                        : "Add faculty member"}
                  </button>
                </div>
              </form>
            </div>
          </section>
        </div>
      )}
    </main>
  );
}

export default Faculty;