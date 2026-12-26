
import { useCallback, useEffect, useMemo, useState } from "react";
import API from "../api";
import { useTheme } from "../context/ThemeContext";
import {
  FaBolt,
  FaCalendarAlt,
  FaCheckCircle,
  FaClock,
  FaExclamationTriangle,
  FaHistory,
  FaPlus,
  FaSyncAlt,
  FaTimes,
} from "react-icons/fa";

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

  const page = darkMode
    ? "min-h-screen bg-[#080d1b] text-slate-100"
    : "min-h-screen bg-slate-50 text-slate-900";

  const panel = darkMode
    ? "border-white/10 bg-[#111a2e]"
    : "border-slate-200 bg-white";

  const muted = darkMode ? "text-slate-400" : "text-slate-500";

  const field = `w-full rounded-xl border px-4 py-3 text-sm outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20 ${
    darkMode
      ? "border-white/10 bg-[#0b1222] text-white"
      : "border-slate-200 bg-white text-slate-900"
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
      setError(
        err.response?.data?.message ||
          "Unable to load Campus Impact data."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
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
      setError(
        err.response?.data?.message ||
          "Unable to load request analysis."
      );
    }
  };

  const updateField = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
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
      setForm(emptyForm);

      await loadData();

      if (created?.request?.id || created?.id) {
        await loadDetails(created.request?.id || created.id);
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to create the unavailability request."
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

    if (
      impacts.length === 0 ||
      impacts.some(
        (impact) =>
          !Array.isArray(impact.suggestions) ||
          selections[String(impact.id)] === "" ||
          !Number.isInteger(Number(selections[String(impact.id)])) ||
          !impact.suggestions[Number(selections[String(impact.id)])]
      )
    ) {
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
      await loadData();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to approve this request."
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
      await loadData();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to reject this request."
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

  const statusStyle = (status) => {
    if (status === "approved" || status === "applied") {
      return "bg-emerald-500/10 text-emerald-500";
    }

    if (status === "rejected") {
      return "bg-rose-500/10 text-rose-500";
    }

    return "bg-amber-500/10 text-amber-500";
  };

  const renderObject = (object) => {
    if (!object || typeof object !== "object") {
      return (
        <p className="text-sm">
          {formatValue(object)}
        </p>
      );
    }

    return (
      <div className="grid gap-3 sm:grid-cols-2">
        {Object.entries(object).map(([key, value]) => (
          <div
            key={key}
            className={`rounded-xl p-3 ${
              darkMode ? "bg-white/[0.04]" : "bg-slate-50"
            }`}
          >
            <p className={`mb-1 text-xs ${muted}`}>
              {humanize(key)}
            </p>

            <p className="break-words text-sm font-semibold">
              {formatValue(value)}
            </p>
          </div>
        ))}
      </div>
    );
  };

  return (
    <main className={page}>
      <div className="mx-auto max-w-[1500px] space-y-7 px-4 py-8 sm:px-6 lg:px-9">

        {/* Page header */}
        <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="mb-2 text-xs font-bold uppercase tracking-[0.2em] text-cyan-500">
              Academic continuity
            </p>

            <h1 className="text-3xl font-black tracking-tight">
              Campus Impact Engine
              <span className="text-violet-500">.</span>
            </h1>

            <p className={`mt-2 text-sm ${muted}`}>
              Analyze faculty unavailability and coordinate timetable changes.
            </p>
          </div>

          <div className="flex gap-2">
            <button
              onClick={loadData}
              disabled={loading}
              className={`rounded-xl border px-4 py-3 text-sm font-semibold ${panel}`}
            >
              <FaSyncAlt className="mr-2 inline" />
              Refresh
            </button>

            <button
              onClick={() => {
                setShowForm(!showForm);
                setError("");
              }}
              className="rounded-xl bg-violet-600 px-4 py-3 text-sm font-semibold text-white hover:bg-violet-700"
            >
              <FaPlus className="mr-2 inline" />
              New request
            </button>
          </div>
        </header>

        {/* Error message */}
        {error && (
          <div className="rounded-xl border border-rose-500/20 bg-rose-500/10 p-4 text-sm text-rose-500">
            {error}
          </div>
        )}

        {/* Success message */}
        {notice && (
          <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-4 text-sm text-emerald-500">
            <FaCheckCircle className="mr-2 inline" />
            {notice}
          </div>
        )}

        {/* Statistics */}
        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[
            ["Total requests", stats.total, FaHistory],
            ["Pending review", stats.pending, FaClock],
            [
              "Unresolved classes",
              stats.unresolved,
              FaExclamationTriangle,
            ],
            ["Changes applied", stats.applied, FaCheckCircle],
          ].map(([label, value, Icon]) => (
            <article
              key={label}
              className={`rounded-2xl border p-5 ${panel}`}
            >
              <div className="flex items-center justify-between">
                <p className={`text-sm ${muted}`}>
                  {label}
                </p>

                <Icon className="text-violet-400" />
              </div>

              <p className="mt-3 text-3xl font-black">
                {value}
              </p>
            </article>
          ))}
        </section>

        {/* New request form */}
        {showForm && (
          <section className={`rounded-2xl border p-6 ${panel}`}>
            <div className="mb-6 flex items-center justify-between">
              <div>
                <h2 className="text-xl font-bold">
                  Record faculty unavailability
                </h2>

                <p className={`mt-1 text-sm ${muted}`}>
                  The system will analyze affected classes and alternatives.
                </p>
              </div>

              <button
                onClick={() => setShowForm(false)}
                className={muted}
                aria-label="Close form"
              >
                <FaTimes />
              </button>
            </div>

            <form
              onSubmit={createRequest}
              className="grid gap-5 md:grid-cols-2"
            >
              <label className="text-sm font-medium">
                Request type

                <select
                  name="scope"
                  value={form.scope}
                  onChange={updateField}
                  className={`${field} mt-2`}
                >
                  <option value="one_time">
                    One-time absence
                  </option>

                  <option value="recurring">
                    Recurring unavailability
                  </option>
                </select>
              </label>

              <label className="text-sm font-medium">
                Faculty member

                <select
                  name="unavailable_faculty_id"
                  value={form.unavailable_faculty_id}
                  onChange={updateField}
                  className={`${field} mt-2`}
                  required
                >
                  <option value="">
                    Select faculty
                  </option>

                  {faculty.map((person) => (
                    <option
                      key={person.id}
                      value={person.id}
                    >
                      {person.name} — {person.department || "Faculty"}
                    </option>
                  ))}
                </select>
              </label>

              {form.scope === "one_time" ? (
                <label className="text-sm font-medium">
                  Absence date

                  <input
                    type="date"
                    name="unavailable_date"
                    value={form.unavailable_date}
                    onChange={updateField}
                    className={`${field} mt-2`}
                    required
                  />
                </label>
              ) : (
                <label className="text-sm font-medium">
                  Day of week

                  <select
                    name="day_of_week"
                    value={form.day_of_week}
                    onChange={updateField}
                    className={`${field} mt-2`}
                  >
                    {DAYS.map((day) => (
                      <option key={day}>
                        {day}
                      </option>
                    ))}
                  </select>
                </label>
              )}

              <div className="grid grid-cols-2 gap-3">
                <label className="text-sm font-medium">
                  Start time

                  <input
                    type="time"
                    name="unavailable_start_time"
                    value={form.unavailable_start_time}
                    onChange={updateField}
                    className={`${field} mt-2`}
                  />
                </label>

                <label className="text-sm font-medium">
                  End time

                  <input
                    type="time"
                    name="unavailable_end_time"
                    value={form.unavailable_end_time}
                    onChange={updateField}
                    className={`${field} mt-2`}
                  />
                </label>
              </div>

              <label className="text-sm font-medium md:col-span-2">
                Reason

                <textarea
                  name="reason"
                  value={form.reason}
                  onChange={updateField}
                  maxLength={1000}
                  rows={3}
                  required
                  placeholder="Enter the reason for faculty unavailability..."
                  className={`${field} mt-2`}
                />
              </label>

              <div className="flex flex-wrap gap-3 md:col-span-2">
                <button
                  type="submit"
                  disabled={saving || faculty.length === 0}
                  className="rounded-xl bg-violet-600 px-6 py-3 text-sm font-bold text-white disabled:opacity-50"
                >
                  {saving ? "Analyzing..." : "Analyze impact"}
                </button>

                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className={`rounded-xl border px-6 py-3 text-sm font-semibold ${panel}`}
                >
                  Cancel
                </button>
              </div>
            </form>
          </section>
        )}

        {/* Selected request analysis */}
        {selected && (
          <section className={`space-y-6 rounded-2xl border p-6 ${panel}`}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className={`text-xs uppercase tracking-widest ${muted}`}>
                  Request #{selected.request.id}
                </p>

                <h2 className="mt-1 text-xl font-bold">
                  Impact analysis
                </h2>
              </div>

              <span
                className={`rounded-full px-3 py-1 text-xs font-bold ${statusStyle(
                  selected.request.status
                )}`}
              >
                {selected.request.status}
              </span>
            </div>

            {/* Request information */}
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {[
                ["Faculty", selected.request.faculty_name],
                ["Scope", selected.request.scope],
                [
                  "Date / day",
                  selected.request.unavailable_date
                    ? formatDate(selected.request.unavailable_date)
                    : selected.request.day_of_week,
                ],
                [
                  "Unavailable hours",
                  selected.request.unavailable_start_time
                    ? `${selected.request.unavailable_start_time} – ${selected.request.unavailable_end_time}`
                    : "Full day",
                ],
                ["Reason", selected.request.reason],
              ].map(([label, value]) => (
                <div
                  key={label}
                  className={`rounded-xl p-4 ${
                    darkMode ? "bg-white/[0.04]" : "bg-slate-50"
                  }`}
                >
                  <p className={`text-xs ${muted}`}>
                    {label}
                  </p>

                  <p className="mt-1 break-words text-sm font-semibold">
                    {formatValue(value)}
                  </p>
                </div>
              ))}
            </div>

            {/* Affected timetable entries */}
            <div>
              <h3 className="mb-4 text-lg font-bold">
                Affected timetable entries ({selected.impacts.length})
              </h3>

              {selected.impacts.length === 0 && (
                <p className={`rounded-xl p-4 text-sm ${muted}`}>
                  No timetable entries were affected by this request.
                </p>
              )}

              {selected.impacts.map((impact, index) => {
                const suggestions = Array.isArray(impact.suggestions)
                  ? impact.suggestions
                  : [];

                return (
                  <article
                    key={impact.id}
                    className={`mb-5 rounded-2xl border p-5 ${
                      darkMode
                        ? "border-white/10 bg-[#0b1222]"
                        : "border-slate-200 bg-slate-50"
                    }`}
                  >
                    <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                      <h4 className="font-bold">
                        Class {index + 1} —{" "}
                        {impact.subject_name || "Affected class"}
                      </h4>

                      <span
                        className={`rounded-full px-3 py-1 text-xs font-semibold ${statusStyle(
                          impact.status
                        )}`}
                      >
                        {impact.status}
                      </span>
                    </div>

                    <p className={`mb-3 text-xs font-bold uppercase tracking-wider ${muted}`}>
                      Original schedule
                    </p>

                    {renderObject(impact.original_snapshot)}

                    {/* Suggested alternatives */}
                    <div className="mt-6">
                      <h5 className="mb-3 text-sm font-bold">
                        Suggested alternatives ({suggestions.length})
                      </h5>

                      {suggestions.length === 0 ? (
                        <div className="rounded-xl border border-amber-500/20 bg-amber-500/10 p-4 text-sm text-amber-500">
                          <FaExclamationTriangle className="mr-2 inline" />
                          No valid replacement was found with the current faculty,
                          classroom and timetable availability. This entry cannot
                          be approved automatically.
                        </div>
                      ) : (
                        <div className="grid gap-3 lg:grid-cols-2">
                          {suggestions.map(
                            (suggestion, suggestionIndex) => {
                              const chosen =
                                String(selections[String(impact.id)]) ===
                                String(suggestionIndex);

                              return (
                                <label
                                  key={suggestionIndex}
                                  className={`cursor-pointer rounded-xl border p-4 transition ${
                                    chosen
                                      ? "border-violet-500 bg-violet-500/10"
                                      : darkMode
                                        ? "border-white/10"
                                        : "border-slate-200"
                                  }`}
                                >
                                  <div className="mb-3 flex items-center gap-2">
                                    <input
                                      type="radio"
                                      name={`impact-${impact.id}`}
                                      checked={chosen}
                                      onChange={() =>
                                        setSelections((current) => ({
                                          ...current,
                                          [String(impact.id)]: String(
                                            suggestionIndex
                                          ),
                                        }))
                                      }
                                      className="accent-violet-600"
                                    />

                                    <span className="text-sm font-bold">
                                      Alternative {suggestionIndex + 1}
                                    </span>
                                  </div>

                                  {renderObject(suggestion)}
                                </label>
                              );
                            }
                          )}
                        </div>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>

            {/* Approval and rejection */}
            {selected.request.status === "pending" && (
              <div className="flex flex-wrap gap-3 border-t border-white/10 pt-5">
                <button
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
                  className="rounded-xl bg-emerald-600 px-6 py-3 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <FaCheckCircle className="mr-2 inline" />
                  {saving ? "Applying..." : "Approve & apply changes"}
                </button>

                <button
                  onClick={rejectRequest}
                  disabled={saving}
                  className="rounded-xl bg-rose-500/10 px-6 py-3 text-sm font-bold text-rose-500 disabled:opacity-50"
                >
                  <FaTimes className="mr-2 inline" />
                  Reject request
                </button>
              </div>
            )}

            <button
              onClick={() => setSelected(null)}
              className={`text-sm font-semibold ${muted}`}
            >
              ← Back to all requests
            </button>
          </section>
        )}

        {/* Request history */}
        <section className={`overflow-hidden rounded-2xl border ${panel}`}>
          <div className="flex items-center justify-between border-b border-white/10 p-5">
            <div>
              <h2 className="text-lg font-bold">
                Unavailability requests
              </h2>

              <p className={`mt-1 text-xs ${muted}`}>
                Review analysis, alternatives and timetable decisions.
              </p>
            </div>

            <FaCalendarAlt className="text-xl text-violet-400" />
          </div>

          {loading ? (
            <p className={`p-8 text-center text-sm ${muted}`}>
              Loading requests...
            </p>
          ) : requests.length === 0 ? (
            <p className={`p-8 text-center text-sm ${muted}`}>
              No requests yet. Create a request to analyze timetable impact.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[750px] text-left text-sm">
                <thead
                  className={
                    darkMode ? "bg-white/[0.04]" : "bg-slate-50"
                  }
                >
                  <tr className={muted}>
                    <th className="px-5 py-4">Faculty</th>
                    <th className="px-5 py-4">Date / day</th>
                    <th className="px-5 py-4">Affected</th>
                    <th className="px-5 py-4">Unresolved</th>
                    <th className="px-5 py-4">Status</th>
                    <th className="px-5 py-4">Action</th>
                  </tr>
                </thead>

                <tbody>
                  {requests.map((request) => (
                    <tr
                      key={request.id}
                      className="border-t border-white/10"
                    >
                      <td className="px-5 py-4 font-semibold">
                        {request.faculty_name}
                      </td>

                      <td className="px-5 py-4">
                        {request.unavailable_date
                          ? formatDate(request.unavailable_date)
                          : request.day_of_week}
                      </td>

                      <td className="px-5 py-4">
                        {request.affected_count}
                      </td>

                      <td className="px-5 py-4">
                        {request.unresolved_count}
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-bold ${statusStyle(
                            request.status
                          )}`}
                        >
                          {request.status}
                        </span>
                      </td>

                      <td className="px-5 py-4">
                        <button
                          onClick={() => loadDetails(request.id)}
                          className="font-semibold text-violet-500 hover:text-violet-400"
                        >
                          View analysis →
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Footer information */}
        <p className={`text-xs ${muted}`}>
          <FaBolt className="mr-1 inline text-cyan-500" />
          Timetable changes are applied only after administrator approval.
          One-time requests preserve the recurring timetable.
        </p>
      </div>
    </main>
  );
}

export default CampusImpact;