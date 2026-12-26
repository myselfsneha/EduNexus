
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity,
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  Check,
  CheckCircle2,
  Clock3,
  RefreshCw,
  Plus,
  Search,
  ShieldCheck,
  UserRound,
  X,
  History,
} from "lucide-react";

import API from "../api";
import { useTheme } from "../context/ThemeContext";

const DAYS = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];

const emptyForm = {
  scope: "one_time",
  unavailable_faculty_id: "",
  unavailable_date: new Date().toLocaleDateString("en-CA"),
  day_of_week: "Monday",
  unavailable_start_time: "",
  unavailable_end_time: "",
  reason: "",
};

const humanize = (key) =>
  String(key)
    .replace(/_/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());

const formatValue = (value) => {
  if (value === null || value === undefined || value === "") return "—";
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
};

const formatDate = (value) => {
  if (!value) return "—";

  const raw = String(value);

  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
    return raw;
  }

  const date = new Date(raw);

  if (Number.isNaN(date.getTime())) {
    return raw;
  }

  return date.toLocaleDateString("en-CA", {
    timeZone: "Asia/Kolkata",
  });
};

const getErrorMessage = (err, fallback) =>
  err.response?.data?.message || fallback;

function CampusImpact() {
  const { darkMode } = useTheme();

  const [faculty, setFaculty] = useState([]);
  const [requests, setRequests] = useState([]);
  const [selected, setSelected] = useState(null);
  const [selections, setSelections] = useState({});
  const [form, setForm] = useState(emptyForm);

  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [searchTerm, setSearchTerm] = useState("");

  const surface = darkMode
    ? "border-slate-800 bg-slate-900"
    : "border-slate-200 bg-white";

  const heading = darkMode ? "text-slate-100" : "text-slate-900";
  const muted = darkMode ? "text-slate-400" : "text-slate-500";

  const field = `w-full rounded-xl border px-4 py-3 text-sm outline-none transition focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 disabled:cursor-not-allowed disabled:opacity-60 ${
    darkMode
      ? "border-slate-700 bg-slate-950 text-slate-100 placeholder:text-slate-500"
      : "border-slate-200 bg-white text-slate-800 placeholder:text-slate-400"
  }`;

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const [facultyResponse, requestResponse] = await Promise.all([
        API.get("/faculty"),
        API.get("/impact/requests"),
      ]);

      setFaculty(
        (facultyResponse.data?.data || []).filter(
          (person) => person.status === "active"
        )
      );

      setRequests(requestResponse.data?.data || []);
    } catch (err) {
      console.error("Failed to load Campus Impact data:", err);

      setError(
        getErrorMessage(
          err,
          "Unable to load Campus Impact data. Please try again."
        )
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    const initializeData = async () => {
      await Promise.resolve();

      if (cancelled) return;

      await loadData();
    };

    initializeData();

    return () => {
      cancelled = true;
    };
  }, [loadData]);

  const loadDetails = async (id) => {
    setError("");
    setNotice("");
    setSelected(null);
    setSelections({});

    try {
      const response = await API.get(`/impact/requests/${id}`);
      const data = response.data.data;

      setSelected(data);

      setSelections(
        Object.fromEntries(
          (data.impacts || []).map((impact) => [
            String(impact.id),
            "",
          ])
        )
      );
    } catch (err) {
      console.error("Failed to load request analysis:", err);

      setError(
        getErrorMessage(err, "Unable to load request analysis.")
      );
    }
  };

  const updateField = (event) => {
    const { name, value } = event.target;

    setForm((current) => ({
      ...current,
      [name]: value,
    }));

    setError("");
  };

  const createRequest = async (event) => {
    event.preventDefault();

    setSaving(true);
    setError("");
    setNotice("");

    const payload = {
      scope: form.scope,
      unavailable_faculty_id: Number(form.unavailable_faculty_id),
      unavailable_start_time: form.unavailable_start_time || null,
      unavailable_end_time: form.unavailable_end_time || null,
      reason: form.reason.trim(),
      ...(form.scope === "one_time"
        ? { unavailable_date: form.unavailable_date }
        : { day_of_week: form.day_of_week }),
    };

    try {
      const response = await API.post("/impact/requests", payload);
      const created = response.data.data;

      setNotice(
        response.data.message || "Request analyzed successfully."
      );

      setShowForm(false);
      setForm({
        ...emptyForm,
        unavailable_date: new Date().toLocaleDateString("en-CA"),
      });

      await loadData();

      const createdId = created?.request?.id || created?.id;

      if (createdId) {
        await loadDetails(createdId);
      }
    } catch (err) {
      console.error("Failed to create request:", err);

      setError(
        getErrorMessage(
          err,
          "Unable to create the unavailability request."
        )
      );
    } finally {
      setSaving(false);
    }
  };

  const approveRequest = async () => {
    if (!selected) return;

    const impacts = Array.isArray(selected.impacts)
      ? selected.impacts
      : [];

    const hasInvalidSelection = impacts.some((impact) => {
      const selectedIndex = selections[String(impact.id)];

      return (
        !Array.isArray(impact.suggestions) ||
        selectedIndex === "" ||
        !Number.isInteger(Number(selectedIndex)) ||
        !impact.suggestions[Number(selectedIndex)]
      );
    });

    if (impacts.length === 0 || hasInvalidSelection) {
      setError(
        "Select a valid replacement for every affected class."
      );
      return;
    }

    setSaving(true);
    setError("");
    setNotice("");

    try {
      const selectionPayload = Object.fromEntries(
        impacts.map((impact) => [
          String(impact.id),
          Number(selections[String(impact.id)]),
        ])
      );

      const response = await API.post(
        `/impact/requests/${selected.request.id}/approve`,
        { selections: selectionPayload }
      );

      setNotice(
        response.data.message || "Changes applied successfully."
      );

      setSelected(null);
      setSelections({});

      await loadData();
    } catch (err) {
      console.error("Failed to approve request:", err);

      setError(
        getErrorMessage(err, "Unable to approve this request.")
      );
    } finally {
      setSaving(false);
    }
  };

  const rejectRequest = async () => {
    if (!selected) return;

    if (!window.confirm("Reject this campus impact request?")) {
      return;
    }

    setSaving(true);
    setError("");
    setNotice("");

    try {
      const response = await API.post(
        `/impact/requests/${selected.request.id}/reject`
      );

      setNotice(response.data.message || "Request rejected.");

      setSelected(null);
      setSelections({});

      await loadData();
    } catch (err) {
      console.error("Failed to reject request:", err);

      setError(
        getErrorMessage(err, "Unable to reject this request.")
      );
    } finally {
      setSaving(false);
    }
  };

  const stats = useMemo(
    () => ({
      total: requests.length,

      pending: requests.filter(
        (item) => item.status === "pending"
      ).length,

      unresolved: requests.reduce(
        (sum, item) =>
          sum + Number(item.unresolved_count || 0),
        0
      ),

      applied: requests.reduce(
        (sum, item) =>
          sum + Number(item.applied_count || 0),
        0
      ),
    }),
    [requests]
  );

  const filteredRequests = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();

    if (!query) return requests;

    return requests.filter((request) =>
      [
        request.faculty_name,
        request.status,
        request.scope,
        request.reason,
        request.unavailable_date,
        request.day_of_week,
      ].some((value) =>
        String(value || "").toLowerCase().includes(query)
      )
    );
  }, [requests, searchTerm]);

  const statusStyle = (status) => {
    if (status === "approved" || status === "applied") {
      return darkMode
        ? "bg-emerald-400/10 text-emerald-300"
        : "bg-emerald-50 text-emerald-700";
    }

    if (status === "rejected") {
      return darkMode
        ? "bg-rose-400/10 text-rose-300"
        : "bg-rose-50 text-rose-700";
    }

    return darkMode
      ? "bg-amber-400/10 text-amber-300"
      : "bg-amber-50 text-amber-700";
  };

  const renderObject = (object) => {
    if (!object || typeof object !== "object") {
      return (
        <p className={`text-sm ${heading}`}>
          {formatValue(object)}
        </p>
      );
    }

    return (
      <div className="grid gap-3 sm:grid-cols-2">
        {Object.entries(object).map(([key, value]) => (
          <div
            key={key}
            className={`rounded-xl border p-3 ${
              darkMode
                ? "border-slate-800 bg-slate-900"
                : "border-slate-200 bg-white"
            }`}
          >
            <p className={`mb-1 text-xs ${muted}`}>
              {humanize(key)}
            </p>

            <p className={`break-words text-sm font-semibold ${heading}`}>
              {formatValue(value)}
            </p>
          </div>
        ))}
      </div>
    );
  };

  const closeForm = () => {
    if (saving) return;

    setShowForm(false);
    setForm({
      ...emptyForm,
      unavailable_date: new Date().toLocaleDateString("en-CA"),
    });
    setError("");
  };

  const statCards = [
    {
      label: "Total requests",
      value: stats.total,
      description: "Recorded unavailability",
      icon: History,
      iconStyle: darkMode
        ? "bg-indigo-400/10 text-indigo-300"
        : "bg-indigo-50 text-indigo-600",
    },
    {
      label: "Pending review",
      value: stats.pending,
      description: "Awaiting a decision",
      icon: Clock3,
      iconStyle: darkMode
        ? "bg-amber-400/10 text-amber-300"
        : "bg-amber-50 text-amber-700",
    },
    {
      label: "Unresolved classes",
      value: stats.unresolved,
      description: "Without an applied solution",
      icon: AlertCircle,
      iconStyle: darkMode
        ? "bg-rose-400/10 text-rose-300"
        : "bg-rose-50 text-rose-700",
    },
    {
      label: "Changes applied",
      value: stats.applied,
      description: "Successfully coordinated",
      icon: CheckCircle2,
      iconStyle: darkMode
        ? "bg-emerald-400/10 text-emerald-300"
        : "bg-emerald-50 text-emerald-700",
    },
  ];

  return (
    <main className="min-h-full px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <div className="mx-auto max-w-[1440px] space-y-6">

        {/* Page heading */}
        <header className="flex flex-col justify-between gap-5 xl:flex-row xl:items-end">
          <div>
            <div className={`mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider ${muted}`}>
              <span>Administration</span>
              <span className="text-slate-400">/</span>
              <span>Academic continuity</span>
              <span className="text-slate-400">/</span>
              <span className="text-indigo-500">Campus Impact</span>
            </div>

            <div className="flex items-center gap-3">
              <div className={`flex h-12 w-12 items-center justify-center rounded-2xl ${
                darkMode
                  ? "bg-indigo-400/10 text-indigo-300"
                  : "bg-indigo-50 text-indigo-600"
              }`}>
                <Activity size={25} />
              </div>

              <div>
                <h1 className={`text-2xl font-bold tracking-tight sm:text-3xl ${heading}`}>
                  Campus Impact Engine
                </h1>

                <p className={`mt-1 text-sm ${muted}`}>
                  Keep academic schedules moving when faculty availability changes.
                </p>
              </div>
            </div>

            <p className={`mt-4 max-w-2xl text-sm leading-6 ${muted}`}>
              Analyze timetable disruptions, review alternative arrangements,
              and coordinate changes through an administrator approval workflow.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={loadData}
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
              Refresh
            </button>

            <button
              type="button"
              onClick={() => {
                setShowForm((current) => !current);
                setError("");
                setNotice("");
              }}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 focus:outline-none focus:ring-4 focus:ring-indigo-500/20"
            >
              {showForm ? <X size={17} /> : <Plus size={17} />}
              {showForm ? "Close form" : "New request"}
            </button>
          </div>
        </header>

        {/* Feedback */}
        {error && (
          <div
            role="alert"
            className={`flex items-start gap-2 rounded-xl border p-4 text-sm ${
              darkMode
                ? "border-rose-900 bg-rose-950/40 text-rose-300"
                : "border-rose-200 bg-rose-50 text-rose-800"
            }`}
          >
            <AlertCircle size={17} className="mt-0.5 shrink-0" />
            <span>{error}</span>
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

        {/* Overview */}
        <section
          aria-label="Campus Impact overview"
          className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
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
                      {loading ? "—" : stat.value.toLocaleString("en-IN")}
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

        {/* New request form */}
        {showForm && (
          <section className={`overflow-hidden rounded-2xl border shadow-sm ${surface}`}>
            <div className={`flex items-start justify-between gap-4 border-b p-5 sm:p-6 ${
              darkMode ? "border-slate-800" : "border-slate-100"
            }`}>
              <div className="flex items-start gap-3">
                <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                  darkMode
                    ? "bg-indigo-400/10 text-indigo-300"
                    : "bg-indigo-50 text-indigo-600"
                }`}>
                  <CalendarDays size={20} />
                </div>

                <div>
                  <h2 className={`font-semibold ${heading}`}>
                    Record faculty unavailability
                  </h2>

                  <p className={`mt-1 text-sm ${muted}`}>
                    Submit a disruption for timetable impact analysis.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={closeForm}
                disabled={saving}
                aria-label="Close request form"
                className={`rounded-lg p-2 transition hover:bg-slate-500/10 disabled:opacity-50 ${muted}`}
              >
                <X size={19} />
              </button>
            </div>

            <form onSubmit={createRequest} className="grid gap-5 p-5 sm:p-6 md:grid-cols-2">

              <label className="block">
                <span className={`mb-2 block text-sm font-semibold ${heading}`}>
                  Request type
                </span>

                <select
                  name="scope"
                  value={form.scope}
                  onChange={updateField}
                  className={field}
                  disabled={saving}
                >
                  <option value="one_time">One-time absence</option>
                  <option value="recurring">Recurring unavailability</option>
                </select>
              </label>

              <label className="block">
                <span className={`mb-2 block text-sm font-semibold ${heading}`}>
                  Faculty member <span className="text-rose-500">*</span>
                </span>

                <select
                  name="unavailable_faculty_id"
                  value={form.unavailable_faculty_id}
                  onChange={updateField}
                  className={field}
                  required
                  disabled={saving}
                >
                  <option value="">Select faculty</option>

                  {faculty.map((person) => (
                    <option key={person.id} value={person.id}>
                      {person.name} — {person.department || "Faculty"}
                    </option>
                  ))}
                </select>

                {faculty.length === 0 && (
                  <p className="mt-2 text-xs text-amber-600 dark:text-amber-400">
                    No active faculty members are available.
                  </p>
                )}
              </label>

              {form.scope === "one_time" ? (
                <label className="block">
                  <span className={`mb-2 block text-sm font-semibold ${heading}`}>
                    Absence date
                  </span>

                  <input
                    type="date"
                    name="unavailable_date"
                    value={form.unavailable_date}
                    onChange={updateField}
                    className={field}
                    required
                    disabled={saving}
                  />
                </label>
              ) : (
                <label className="block">
                  <span className={`mb-2 block text-sm font-semibold ${heading}`}>
                    Day of week
                  </span>

                  <select
                    name="day_of_week"
                    value={form.day_of_week}
                    onChange={updateField}
                    className={field}
                    disabled={saving}
                  >
                    {DAYS.map((day) => (
                      <option key={day} value={day}>
                        {day}
                      </option>
                    ))}
                  </select>
                </label>
              )}

              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span className={`mb-2 block text-sm font-semibold ${heading}`}>
                    Start time
                  </span>

                  <input
                    type="time"
                    name="unavailable_start_time"
                    value={form.unavailable_start_time}
                    onChange={updateField}
                    className={field}
                    disabled={saving}
                  />
                </label>

                <label className="block">
                  <span className={`mb-2 block text-sm font-semibold ${heading}`}>
                    End time
                  </span>

                  <input
                    type="time"
                    name="unavailable_end_time"
                    value={form.unavailable_end_time}
                    onChange={updateField}
                    className={field}
                    disabled={saving}
                  />
                </label>
              </div>

              <label className="block md:col-span-2">
                <span className={`mb-2 block text-sm font-semibold ${heading}`}>
                  Reason <span className="text-rose-500">*</span>
                </span>

                <textarea
                  name="reason"
                  value={form.reason}
                  onChange={updateField}
                  maxLength={1000}
                  rows={4}
                  required
                  disabled={saving}
                  placeholder="Explain the reason for faculty unavailability..."
                  className={`${field} resize-y`}
                />

                <p className={`mt-1.5 text-xs ${muted}`}>
                  {form.reason.length}/1000 characters
                </p>
              </label>

              <div className={`flex flex-col-reverse gap-3 border-t pt-5 md:col-span-2 sm:flex-row sm:justify-end ${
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
                  disabled={saving || faculty.length === 0}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {saving ? (
                    <RefreshCw size={16} className="animate-spin" />
                  ) : (
                    <Activity size={16} />
                  )}

                  {saving ? "Analyzing impact..." : "Analyze impact"}
                </button>
              </div>
            </form>
          </section>
        )}

        {/* Selected request analysis */}
        {selected && (
          <section className={`overflow-hidden rounded-2xl border shadow-sm ${surface}`}>
            <div className={`flex flex-col justify-between gap-4 border-b p-5 sm:flex-row sm:items-center sm:p-6 ${
              darkMode ? "border-slate-800" : "border-slate-100"
            }`}>
              <div>
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  className="mb-3 inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-500 transition hover:text-indigo-600"
                >
                  <ArrowLeft size={14} />
                  Back to requests
                </button>

                <p className={`text-xs font-semibold uppercase tracking-wider ${muted}`}>
                  Request #{selected.request.id}
                </p>

                <h2 className={`mt-1 text-xl font-bold ${heading}`}>
                  Impact analysis
                </h2>
              </div>

              <span className={`inline-flex w-fit items-center rounded-full px-3 py-1.5 text-xs font-semibold capitalize ${statusStyle(selected.request.status)}`}>
                {selected.request.status}
              </span>
            </div>

            <div className="space-y-7 p-5 sm:p-6">

              {/* Request information */}
              <div>
                <h3 className={`mb-3 text-sm font-semibold ${heading}`}>
                  Request details
                </h3>

                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {[
                    ["Faculty", selected.request.faculty_name],
                    ["Scope", humanize(selected.request.scope || "")],
                    [
                      "Date / day",
                      selected.request.unavailable_date
                        ? formatDate(selected.request.unavailable_date)
                        : selected.request.day_of_week,
                    ],
                    [
                      "Unavailable hours",
                      selected.request.unavailable_start_time
                        ? `${selected.request.unavailable_start_time} – ${selected.request.unavailable_end_time || "—"}`
                        : "Full day",
                    ],
                    ["Reason", selected.request.reason],
                  ].map(([label, value]) => (
                    <div
                      key={label}
                      className={`rounded-xl border p-4 ${
                        darkMode
                          ? "border-slate-800 bg-slate-950/50"
                          : "border-slate-200 bg-slate-50"
                      }`}
                    >
                      <p className={`text-xs ${muted}`}>
                        {label}
                      </p>

                      <p className={`mt-1 break-words text-sm font-semibold ${heading}`}>
                        {formatValue(value)}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Impacted classes */}
              <div>
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className={`font-semibold ${heading}`}>
                      Affected timetable entries
                    </h3>

                    <p className={`mt-1 text-xs ${muted}`}>
                      Review each affected class and its available alternatives.
                    </p>
                  </div>

                  <span className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                    darkMode
                      ? "bg-slate-800 text-slate-300"
                      : "bg-slate-100 text-slate-600"
                  }`}>
                    {selected.impacts.length} affected
                  </span>
                </div>

                {selected.impacts.length === 0 ? (
                  <div className={`rounded-xl border p-6 text-center ${
                    darkMode
                      ? "border-slate-800 bg-slate-950/40"
                      : "border-slate-200 bg-slate-50"
                  }`}>
                    <CheckCircle2 size={25} className="mx-auto text-emerald-500" />

                    <p className={`mt-3 text-sm font-semibold ${heading}`}>
                      No affected timetable entries
                    </p>

                    <p className={`mt-1 text-xs ${muted}`}>
                      No scheduled classes were affected by this request.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-5">
                    {selected.impacts.map((impact, index) => {
                      const suggestions = Array.isArray(impact.suggestions)
                        ? impact.suggestions
                        : [];

                      return (
                        <article
                          key={impact.id}
                          className={`rounded-2xl border p-4 sm:p-5 ${
                            darkMode
                              ? "border-slate-800 bg-slate-950/40"
                              : "border-slate-200 bg-slate-50/70"
                          }`}
                        >
                          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                            <div>
                              <p className={`text-xs font-semibold uppercase tracking-wider ${muted}`}>
                                Affected class {index + 1}
                              </p>

                              <h4 className={`mt-1 font-semibold ${heading}`}>
                                {impact.subject_name || "Affected class"}
                              </h4>
                            </div>

                            <span className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${statusStyle(impact.status)}`}>
                              {impact.status}
                            </span>
                          </div>

                          {/* Original schedule */}
                          <div>
                            <p className={`mb-3 text-xs font-semibold uppercase tracking-wider ${muted}`}>
                              Original schedule
                            </p>

                            {renderObject(impact.original_snapshot)}
                          </div>

                          {/* Alternatives */}
                          <div className="mt-6">
                            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                              <h5 className={`text-sm font-semibold ${heading}`}>
                                Suggested alternatives
                              </h5>

                              <span className={`text-xs ${muted}`}>
                                {suggestions.length} available
                              </span>
                            </div>

                            {suggestions.length === 0 ? (
                              <div className={`flex items-start gap-3 rounded-xl border p-4 ${
                                darkMode
                                  ? "border-amber-900 bg-amber-950/30 text-amber-300"
                                  : "border-amber-200 bg-amber-50 text-amber-800"
                              }`}>
                                <AlertCircle size={18} className="mt-0.5 shrink-0" />

                                <div>
                                  <p className="text-sm font-semibold">
                                    No valid replacement found
                                  </p>

                                  <p className="mt-1 text-xs leading-5">
                                    No suitable alternative is available with the current
                                    faculty, classroom, and timetable constraints.
                                    This entry cannot be approved automatically.
                                  </p>
                                </div>
                              </div>
                            ) : (
                              <div className="grid gap-3 lg:grid-cols-2">
                                {suggestions.map((suggestion, suggestionIndex) => {
                                  const chosen =
                                    String(selections[String(impact.id)]) ===
                                    String(suggestionIndex);

                                  return (
                                    <label
                                      key={suggestionIndex}
                                      className={`block cursor-pointer rounded-xl border p-4 transition ${
                                        chosen
                                          ? darkMode
                                            ? "border-indigo-400 bg-indigo-400/10"
                                            : "border-indigo-400 bg-indigo-50"
                                          : darkMode
                                            ? "border-slate-800 hover:border-slate-600"
                                            : "border-slate-200 bg-white hover:border-indigo-200"
                                      }`}
                                    >
                                      <div className="mb-4 flex items-center gap-3">
                                        <input
                                          type="radio"
                                          name={`impact-${impact.id}`}
                                          checked={chosen}
                                          onChange={() =>
                                            setSelections((current) => ({
                                              ...current,
                                              [String(impact.id)]: String(suggestionIndex),
                                            }))
                                          }
                                          className="h-4 w-4 accent-indigo-600"
                                        />

                                        <span className={`text-sm font-semibold ${heading}`}>
                                          Alternative {suggestionIndex + 1}
                                        </span>

                                        {chosen && (
                                          <span className="ml-auto inline-flex items-center gap-1 text-xs font-semibold text-indigo-500">
                                            <Check size={13} />
                                            Selected
                                          </span>
                                        )}
                                      </div>

                                      {renderObject(suggestion)}
                                    </label>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Decision actions */}
              {selected.request.status === "pending" && (
                <div className={`flex flex-col gap-3 border-t pt-5 sm:flex-row sm:items-center sm:justify-between ${
                  darkMode ? "border-slate-800" : "border-slate-100"
                }`}>
                  <p className={`max-w-lg text-xs leading-5 ${muted}`}>
                    Review every affected class and select one valid alternative
                    before applying the proposed timetable changes.
                  </p>

                  <div className="flex flex-col gap-3 sm:flex-row">
                    <button
                      type="button"
                      onClick={rejectRequest}
                      disabled={saving}
                      className="inline-flex items-center justify-center gap-2 rounded-xl border border-rose-500/30 px-5 py-3 text-sm font-semibold text-rose-500 transition hover:bg-rose-500/5 disabled:opacity-50"
                    >
                      <X size={16} />
                      Reject request
                    </button>

                    <button
                      type="button"
                      onClick={approveRequest}
                      disabled={
                        saving ||
                        selected.impacts.length === 0 ||
                        selected.impacts.some(
                          (impact) =>
                            !impact.suggestions?.length ||
                            selections[String(impact.id)] === ""
                        )
                      }
                      className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      {saving ? (
                        <RefreshCw size={16} className="animate-spin" />
                      ) : (
                        <ShieldCheck size={17} />
                      )}

                      {saving ? "Applying changes..." : "Approve & apply"}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </section>
        )}

        {/* Request history */}
        <section className={`overflow-hidden rounded-2xl border shadow-sm ${surface}`}>
          <div className={`flex flex-col justify-between gap-4 border-b p-5 sm:flex-row sm:items-center sm:p-6 ${
            darkMode ? "border-slate-800" : "border-slate-100"
          }`}>
            <div>
              <div className="flex items-center gap-2">
                <History size={18} className="text-indigo-500" />

                <h2 className={`font-semibold ${heading}`}>
                  Unavailability requests
                </h2>
              </div>

              <p className={`mt-1 text-sm ${muted}`}>
                Review previous requests, analysis, and timetable decisions.
              </p>
            </div>

            <div className="relative w-full sm:max-w-xs">
              <Search
                size={16}
                className={`pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 ${muted}`}
              />

              <input
                type="search"
                aria-label="Search unavailability requests"
                placeholder="Search requests..."
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
                className={`${field} pl-10 pr-10`}
              />

              {searchTerm && (
                <button
                  type="button"
                  onClick={() => setSearchTerm("")}
                  aria-label="Clear search"
                  className={`absolute right-3 top-1/2 -translate-y-1/2 ${muted}`}
                >
                  <X size={15} />
                </button>
              )}
            </div>
          </div>

          {loading ? (
            <div className={`flex flex-col items-center justify-center px-6 py-16 ${muted}`}>
              <RefreshCw size={24} className="mb-3 animate-spin text-indigo-500" />
              <p className="text-sm">Loading requests...</p>
            </div>
          ) : requests.length === 0 ? (
            <div className="px-6 py-16 text-center">
              <div className={`mx-auto flex h-14 w-14 items-center justify-center rounded-2xl ${
                darkMode
                  ? "bg-slate-800 text-slate-300"
                  : "bg-slate-100 text-slate-500"
              }`}>
                <CalendarDays size={25} />
              </div>

              <h3 className={`mt-4 font-semibold ${heading}`}>
                No requests recorded
              </h3>

              <p className={`mx-auto mt-2 max-w-md text-sm leading-6 ${muted}`}>
                Create a faculty unavailability request to start analyzing
                timetable disruptions and possible alternatives.
              </p>

              <button
                type="button"
                onClick={() => setShowForm(true)}
                className="mt-5 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700"
              >
                <Plus size={16} />
                Create request
              </button>
            </div>
          ) : filteredRequests.length === 0 ? (
            <div className="px-6 py-14 text-center">
              <Search size={24} className={`mx-auto ${muted}`} />

              <h3 className={`mt-3 font-semibold ${heading}`}>
                No matching requests
              </h3>

              <p className={`mt-1 text-sm ${muted}`}>
                Try another search term.
              </p>

              <button
                type="button"
                onClick={() => setSearchTerm("")}
                className="mt-4 text-sm font-semibold text-indigo-500"
              >
                Clear search
              </button>
            </div>
          ) : (
            <>
              {/* Desktop table */}
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full min-w-[850px] text-left text-sm">
                  <thead className={darkMode ? "bg-slate-950/50" : "bg-slate-50"}>
                    <tr className={`text-xs uppercase tracking-wider ${muted}`}>
                      <th className="px-5 py-4 font-semibold">Faculty</th>
                      <th className="px-5 py-4 font-semibold">Date / day</th>
                      <th className="px-5 py-4 font-semibold">Affected</th>
                      <th className="px-5 py-4 font-semibold">Unresolved</th>
                      <th className="px-5 py-4 font-semibold">Status</th>
                      <th className="px-5 py-4 text-right font-semibold">Action</th>
                    </tr>
                  </thead>

                  <tbody className={darkMode ? "divide-y divide-slate-800" : "divide-y divide-slate-100"}>
                    {filteredRequests.map((request) => (
                      <tr
                        key={request.id}
                        className={`transition-colors ${
                          darkMode
                            ? "hover:bg-slate-800/40"
                            : "hover:bg-slate-50"
                        }`}
                      >
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-3">
                            <div className={`flex h-9 w-9 items-center justify-center rounded-lg ${
                              darkMode
                                ? "bg-indigo-400/10 text-indigo-300"
                                : "bg-indigo-50 text-indigo-600"
                            }`}>
                              <UserRound size={17} />
                            </div>

                            <span className={`font-semibold ${heading}`}>
                              {request.faculty_name || "Unknown faculty"}
                            </span>
                          </div>
                        </td>

                        <td className={`px-5 py-4 ${muted}`}>
                          {request.unavailable_date
                            ? formatDate(request.unavailable_date)
                            : request.day_of_week || "—"}
                        </td>

                        <td className={`px-5 py-4 font-medium ${heading}`}>
                          {request.affected_count ?? 0}
                        </td>

                        <td className={`px-5 py-4 font-medium ${heading}`}>
                          {request.unresolved_count ?? 0}
                        </td>

                        <td className="px-5 py-4">
                          <span className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold capitalize ${statusStyle(request.status)}`}>
                            {request.status}
                          </span>
                        </td>

                        <td className="px-5 py-4 text-right">
                          <button
                            type="button"
                            onClick={() => loadDetails(request.id)}
                            className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold text-indigo-600 transition hover:bg-indigo-500/10 dark:text-indigo-400"
                          >
                            View analysis
                            <ArrowRight size={14} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Mobile cards */}
              <div className="grid gap-3 p-4 md:hidden">
                {filteredRequests.map((request) => (
                  <article
                    key={request.id}
                    className={`rounded-xl border p-4 ${
                      darkMode
                        ? "border-slate-800 bg-slate-950/40"
                        : "border-slate-200 bg-slate-50/70"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-3">
                        <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                          darkMode
                            ? "bg-indigo-400/10 text-indigo-300"
                            : "bg-indigo-50 text-indigo-600"
                        }`}>
                          <UserRound size={18} />
                        </div>

                        <div className="min-w-0">
                          <p className={`truncate font-semibold ${heading}`}>
                            {request.faculty_name || "Unknown faculty"}
                          </p>

                          <p className={`mt-1 text-xs ${muted}`}>
                            {request.unavailable_date
                              ? formatDate(request.unavailable_date)
                              : request.day_of_week || "—"}
                          </p>
                        </div>
                      </div>

                      <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${statusStyle(request.status)}`}>
                        {request.status}
                      </span>
                    </div>

                    <div className={`mt-4 grid grid-cols-2 gap-3 border-t pt-3 ${
                      darkMode ? "border-slate-800" : "border-slate-200"
                    }`}>
                      <div>
                        <p className={`text-xs ${muted}`}>Affected classes</p>
                        <p className={`mt-1 font-semibold ${heading}`}>
                          {request.affected_count ?? 0}
                        </p>
                      </div>

                      <div>
                        <p className={`text-xs ${muted}`}>Unresolved</p>
                        <p className={`mt-1 font-semibold ${heading}`}>
                          {request.unresolved_count ?? 0}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => loadDetails(request.id)}
                      className="mt-4 flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700"
                    >
                      View analysis
                      <ArrowRight size={15} />
                    </button>
                  </article>
                ))}
              </div>
            </>
          )}

          <footer className={`flex flex-col gap-1 border-t px-5 py-4 text-xs sm:flex-row sm:items-center sm:justify-between ${
            darkMode
              ? "border-slate-800 text-slate-500"
              : "border-slate-100 text-slate-400"
          }`}>
            <span>EduNexus · Campus Impact Engine</span>

            <span>
              Showing {filteredRequests.length} of {requests.length} requests
            </span>
          </footer>
        </section>

        {/* Product principle */}
        <div className={`flex items-start gap-3 rounded-xl border p-4 ${
          darkMode
            ? "border-slate-800 bg-slate-900/60"
            : "border-slate-200 bg-slate-50"
        }`}>
          <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
            darkMode
              ? "bg-teal-400/10 text-teal-300"
              : "bg-teal-50 text-teal-700"
          }`}>
            <ShieldCheck size={19} />
          </div>

          <div>
            <p className={`text-sm font-semibold ${heading}`}>
              Administrator-controlled timetable changes
            </p>

            <p className={`mt-1 text-xs leading-5 ${muted}`}>
              Proposed changes are reviewed before application. One-time
              approvals preserve the recurring timetable, while recurring
              requests follow the recurring schedule workflow.
            </p>
          </div>
        </div>

        <p className={`text-center text-xs ${muted}`}>
          EduNexus · Academic continuity workspace
        </p>
      </div>
    </main>
  );
}

export default CampusImpact;