
import { useCallback, useEffect, useState } from "react";
import {
  CalendarDays,
  CheckCircle2,
  CircleDollarSign,
  Clock3,
  CreditCard,
  IndianRupee,
  Plus,
  RefreshCw,
  Search,
  X,
  XCircle,
  Wallet,
} from "lucide-react";

import API from "../api";
import { useTheme } from "../context/ThemeContext";

const initialFormData = {
  student_id: "",
  amount: "",
  status: "Pending",
  payment_date: "",
};

function formatDate(dateValue) {
  if (!dateValue) return "—";

  const dateString = String(dateValue).split("T")[0];
  const parts = dateString.split("-");

  if (parts.length !== 3) return dateString;

  const [year, month, day] = parts;
  return `${day}/${month}/${year}`;
}

function formatAmount(amount) {
  const numericAmount = Number(amount);

  if (!Number.isFinite(numericAmount)) return "—";

  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(numericAmount);
}

function getStudentForFee(fee, students) {
  return (
    students.find(
      (item) => String(item.id) === String(fee.student_id)
    ) || null
  );
}

function getStudentName(fee, students) {
  const student = getStudentForFee(fee, students);

  return (
    fee.student_name ||
    fee.name ||
    student?.name ||
    `Student #${fee.student_id ?? "—"}`
  );
}

function Fees() {
  const { darkMode } = useTheme();

  const [students, setStudents] = useState([]);
  const [fees, setFees] = useState([]);
  const [formData, setFormData] = useState(initialFormData);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");

  const panelClass = darkMode
    ? "border-slate-800 bg-slate-900"
    : "border-slate-200 bg-white";

  const headingClass = darkMode
    ? "text-slate-100"
    : "text-slate-900";

  const mutedText = darkMode
    ? "text-slate-400"
    : "text-slate-500";

  const inputStyles = `w-full rounded-xl border px-3.5 py-3 text-sm outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 disabled:cursor-not-allowed disabled:opacity-60 ${
    darkMode
      ? "border-slate-700 bg-slate-950 text-slate-100"
      : "border-slate-200 bg-white text-slate-800"
  }`;

  const fetchStudents = useCallback(async () => {
    const response = await API.get("/students");

    setStudents(
      Array.isArray(response.data?.data)
        ? response.data.data
        : []
    );
  }, []);

  const fetchFees = useCallback(async () => {
    const response = await API.get("/fees");

    setFees(
      Array.isArray(response.data?.data)
        ? response.data.data
        : []
    );
  }, []);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      await Promise.all([
        fetchStudents(),
        fetchFees(),
      ]);
    } catch (err) {
      console.error("Failed to load fee data:", err);
      setError(
        "Couldn't load fee records. Please try refreshing the data."
      );
    } finally {
      setLoading(false);
    }
  }, [fetchStudents, fetchFees]);

  useEffect(() => {
    let cancelled = false;

    const initialize = async () => {
      await Promise.resolve();

      if (!cancelled) {
        loadData();
      }
    };

    initialize();

    return () => {
      cancelled = true;
    };
  }, [loadData]);

  const handleInputChange = (event) => {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));

    setSuccess("");
    setError("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    setError("");
    setSuccess("");

    if (!formData.student_id) {
      setError("Please select a student.");
      return;
    }

    if (
      formData.amount === "" ||
      !Number.isFinite(Number(formData.amount)) ||
      Number(formData.amount) <= 0
    ) {
      setError("Please enter an amount greater than zero.");
      return;
    }

    setSaving(true);

    try {
      await API.post("/fees", formData);

      setFormData(initialFormData);
      setSuccess("Fee record added successfully.");

      await fetchFees();
    } catch (err) {
      console.error("Failed to save fee record:", err);

      setError(
        err.response?.data?.message ||
          "Couldn't save the fee record. Please try again."
      );
    } finally {
      setSaving(false);
    }
  };

  const paidFees = fees.filter(
    (fee) => fee.status === "Paid"
  );

  const pendingFees = fees.filter(
    (fee) => fee.status === "Pending"
  );

  const totalPaid = paidFees.reduce(
    (total, fee) => total + (Number(fee.amount) || 0),
    0
  );

  const totalPending = pendingFees.reduce(
    (total, fee) => total + (Number(fee.amount) || 0),
    0
  );

  const query = searchTerm.trim().toLowerCase();

  const filteredFees = fees.filter((fee) => {
    const studentName = getStudentName(fee, students).toLowerCase();
    const studentId = String(fee.student_id ?? "").toLowerCase();
    const amount = String(fee.amount ?? "").toLowerCase();
    const date = String(fee.payment_date ?? "").toLowerCase();
    const status = String(fee.status ?? "").toLowerCase();

    const matchesSearch =
      !query ||
      studentName.includes(query) ||
      studentId.includes(query) ||
      amount.includes(query) ||
      date.includes(query) ||
      status.includes(query);

    const matchesStatus =
      statusFilter === "All" ||
      fee.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  const summaryCards = [
    {
      title: "Total collected",
      value: formatAmount(totalPaid),
      detail: `${paidFees.length} paid record${paidFees.length === 1 ? "" : "s"}`,
      icon: Wallet,
      tone: "emerald",
    },
    {
      title: "Pending amount",
      value: formatAmount(totalPending),
      detail: `${pendingFees.length} pending record${pendingFees.length === 1 ? "" : "s"}`,
      icon: Clock3,
      tone: "amber",
    },
    {
      title: "Total records",
      value: fees.length.toLocaleString("en-IN"),
      detail: `${students.length} student${students.length === 1 ? "" : "s"} available`,
      icon: CreditCard,
      tone: "indigo",
    },
  ];

  const summaryTone = {
    emerald: darkMode
      ? "bg-emerald-400/10 text-emerald-300"
      : "bg-emerald-50 text-emerald-700",
    amber: darkMode
      ? "bg-amber-400/10 text-amber-300"
      : "bg-amber-50 text-amber-700",
    indigo: darkMode
      ? "bg-indigo-400/10 text-indigo-300"
      : "bg-indigo-50 text-indigo-700",
  };

  const statusStyles = (status) => {
    if (status === "Paid") {
      return darkMode
        ? "bg-emerald-400/10 text-emerald-300"
        : "bg-emerald-50 text-emerald-700";
    }

    if (status === "Pending") {
      return darkMode
        ? "bg-amber-400/10 text-amber-300"
        : "bg-amber-50 text-amber-700";
    }

    return darkMode
      ? "bg-slate-800 text-slate-300"
      : "bg-slate-100 text-slate-600";
  };

  const clearFilters = () => {
    setSearchTerm("");
    setStatusFilter("All");
  };

  const clearForm = () => {
    setFormData(initialFormData);
    setError("");
    setSuccess("");
  };

  return (
    <div className="min-h-full">
      <div className="mx-auto w-full max-w-[1440px] space-y-6">

        {/* Page heading */}
        <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-indigo-600 dark:text-indigo-400">
              <CircleDollarSign size={15} />
              Academic finance
            </div>

            <h1 className={`text-2xl font-bold tracking-tight sm:text-3xl ${headingClass}`}>
              Fee management
            </h1>

            <p className={`mt-2 max-w-2xl text-sm leading-6 ${mutedText}`}>
              Manage student fee records, monitor collections, and keep track
              of outstanding payments.
            </p>
          </div>

          <button
            type="button"
            onClick={loadData}
            disabled={loading}
            className={`inline-flex items-center justify-center gap-2 self-start rounded-xl border px-4 py-2.5 text-sm font-semibold transition hover:border-indigo-300 hover:text-indigo-600 disabled:cursor-not-allowed disabled:opacity-50 sm:self-auto ${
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

        {/* Summary cards */}
        <section
          aria-label="Fee summary"
          className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3"
        >
          {summaryCards.map((card) => {
            const Icon = card.icon;

            return (
              <article
                key={card.title}
                className={`rounded-2xl border p-5 shadow-sm transition hover:shadow-md sm:p-6 ${panelClass}`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className={`text-sm font-medium ${mutedText}`}>
                      {card.title}
                    </p>

                    <p className={`mt-3 break-words text-2xl font-bold tracking-tight sm:text-3xl ${headingClass}`}>
                      {loading ? "—" : card.value}
                    </p>

                    <p className={`mt-2 text-xs ${mutedText}`}>
                      {card.detail}
                    </p>
                  </div>

                  <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${summaryTone[card.tone]}`}>
                    <Icon size={20} />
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
            className={`flex flex-col gap-3 rounded-xl border p-4 text-sm sm:flex-row sm:items-center sm:justify-between ${
              darkMode
                ? "border-rose-900 bg-rose-950/40 text-rose-300"
                : "border-rose-200 bg-rose-50 text-rose-800"
            }`}
          >
            <div className="flex items-start gap-2">
              <XCircle size={18} className="mt-0.5 shrink-0" />
              <p>{error}</p>
            </div>

            <button
              type="button"
              onClick={loadData}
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
            <CheckCircle2 size={18} />
            {success}
          </div>
        )}

        {/* Add fee record */}
        <section className={`overflow-hidden rounded-2xl border shadow-sm ${panelClass}`}>
          <div className={`flex items-center gap-3 border-b px-5 py-5 sm:px-6 ${darkMode ? "border-slate-800" : "border-slate-100"}`}>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-white">
              <Plus size={20} />
            </div>

            <div>
              <h2 className={`font-semibold ${headingClass}`}>
                Add fee record
              </h2>
              <p className={`mt-0.5 text-sm ${mutedText}`}>
                Record a student's fee amount and payment status.
              </p>
            </div>
          </div>

          <form
            onSubmit={handleSubmit}
            className="grid grid-cols-1 gap-4 p-5 sm:p-6 md:grid-cols-2 xl:grid-cols-4"
          >
            <div>
              <label htmlFor="fee-student" className={`mb-2 block text-sm font-medium ${headingClass}`}>
                Student <span className="text-rose-500">*</span>
              </label>

              <select
                id="fee-student"
                name="student_id"
                className={inputStyles}
                value={formData.student_id}
                onChange={handleInputChange}
                required
                disabled={loading || saving}
              >
                <option value="">Select student</option>

                {students.map((student) => (
                  <option key={student.id} value={student.id}>
                    {student.name} (#{student.id})
                  </option>
                ))}
              </select>

              {students.length === 0 && !loading && (
                <p className={`mt-2 text-xs ${mutedText}`}>
                  No students found. Add a student before recording fees.
                </p>
              )}
            </div>

            <div>
              <label htmlFor="fee-amount" className={`mb-2 block text-sm font-medium ${headingClass}`}>
                Amount (₹) <span className="text-rose-500">*</span>
              </label>

              <input
                id="fee-amount"
                name="amount"
                type="number"
                min="0.01"
                step="any"
                inputMode="decimal"
                placeholder="e.g. 5000"
                className={inputStyles}
                value={formData.amount}
                onChange={handleInputChange}
                required
                disabled={saving}
              />
            </div>

            <div>
              <label htmlFor="fee-status" className={`mb-2 block text-sm font-medium ${headingClass}`}>
                Payment status
              </label>

              <select
                id="fee-status"
                name="status"
                className={inputStyles}
                value={formData.status}
                onChange={handleInputChange}
                disabled={saving}
              >
                <option value="Paid">Paid</option>
                <option value="Pending">Pending</option>
              </select>
            </div>

            <div>
              <label htmlFor="fee-date" className={`mb-2 block text-sm font-medium ${headingClass}`}>
                Payment date
              </label>

              <input
                id="fee-date"
                name="payment_date"
                type="date"
                className={inputStyles}
                value={formData.payment_date}
                onChange={handleInputChange}
                disabled={saving}
              />
            </div>

            <div className="flex flex-col gap-3 sm:flex-row md:col-span-2 xl:col-span-4 xl:justify-end">
              <button
                type="button"
                onClick={clearForm}
                disabled={saving}
                className={`inline-flex items-center justify-center gap-2 rounded-xl border px-5 py-3 text-sm font-semibold transition disabled:opacity-50 ${
                  darkMode
                    ? "border-slate-700 text-slate-300 hover:bg-slate-800"
                    : "border-slate-200 text-slate-600 hover:bg-slate-50"
                }`}
              >
                <X size={16} />
                Clear form
              </button>

              <button
                type="submit"
                disabled={saving || loading || students.length === 0}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 focus:outline-none focus:ring-4 focus:ring-indigo-500/20 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {saving ? (
                  <>
                    <RefreshCw size={16} className="animate-spin" />
                    Saving fee...
                  </>
                ) : (
                  <>
                    <Plus size={17} />
                    Save fee record
                  </>
                )}
              </button>
            </div>
          </form>
        </section>

        {/* Fee records */}
        <section className={`overflow-hidden rounded-2xl border shadow-sm ${panelClass}`}>
          <div className={`border-b p-5 sm:p-6 ${darkMode ? "border-slate-800" : "border-slate-100"}`}>
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <h2 className={`font-semibold ${headingClass}`}>
                  Fee records
                </h2>

                <p className={`mt-1 text-sm ${mutedText}`}>
                  Showing {filteredFees.length} of {fees.length} records
                </p>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="relative">
                  <Search
                    size={17}
                    className={`pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 ${mutedText}`}
                  />

                  <label htmlFor="fee-search" className="sr-only">
                    Search fee records
                  </label>

                  <input
                    id="fee-search"
                    type="search"
                    placeholder="Search student, amount or date..."
                    value={searchTerm}
                    onChange={(event) => setSearchTerm(event.target.value)}
                    className={`${inputStyles} pl-10`}
                  />
                </div>

                <div>
                  <label htmlFor="fee-filter" className="sr-only">
                    Filter by payment status
                  </label>

                  <select
                    id="fee-filter"
                    value={statusFilter}
                    onChange={(event) => setStatusFilter(event.target.value)}
                    className={inputStyles}
                  >
                    <option value="All">All statuses</option>
                    <option value="Paid">Paid</option>
                    <option value="Pending">Pending</option>
                  </select>
                </div>
              </div>
            </div>

            {(searchTerm.trim() || statusFilter !== "All") && (
              <button
                type="button"
                onClick={clearFilters}
                className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 transition hover:text-indigo-700 dark:text-indigo-400"
              >
                Clear filters
                <X size={13} />
              </button>
            )}
          </div>

          {loading ? (
            <div className="flex flex-col items-center justify-center gap-3 px-6 py-16">
              <RefreshCw size={24} className="animate-spin text-indigo-500" />
              <p className={`text-sm ${mutedText}`}>
                Loading fee records...
              </p>
            </div>
          ) : fees.length === 0 ? (
            <div className="px-6 py-16 text-center">
              <div className={`mx-auto flex h-14 w-14 items-center justify-center rounded-2xl ${darkMode ? "bg-slate-800 text-slate-300" : "bg-indigo-50 text-indigo-600"}`}>
                <IndianRupee size={25} />
              </div>

              <h3 className={`mt-4 font-semibold ${headingClass}`}>
                No fee records yet
              </h3>

              <p className={`mx-auto mt-2 max-w-sm text-sm ${mutedText}`}>
                Fee records will appear here once you add the first entry
                using the form above.
              </p>
            </div>
          ) : filteredFees.length === 0 ? (
            <div className="px-6 py-14 text-center">
              <div className={`mx-auto flex h-12 w-12 items-center justify-center rounded-xl ${darkMode ? "bg-slate-800 text-slate-400" : "bg-slate-100 text-slate-500"}`}>
                <Search size={21} />
              </div>

              <h3 className={`mt-3 font-semibold ${headingClass}`}>
                No matching records
              </h3>

              <p className={`mt-1 text-sm ${mutedText}`}>
                Try changing your search or status filter.
              </p>

              <button
                type="button"
                onClick={clearFilters}
                className="mt-4 text-sm font-semibold text-indigo-600 hover:text-indigo-700 dark:text-indigo-400"
              >
                Clear filters
              </button>
            </div>
          ) : (
            <>
              {/* Mobile cards */}
              <div className="grid grid-cols-1 gap-3 p-4 md:hidden">
                {filteredFees.map((fee, index) => {
                  const studentName = getStudentName(fee, students);

                  return (
                    <article
                      key={fee.id ?? `${fee.student_id}-${fee.payment_date}-${index}`}
                      className={`rounded-xl border p-4 ${darkMode ? "border-slate-800 bg-slate-950/50" : "border-slate-200 bg-slate-50/70"}`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex min-w-0 items-center gap-3">
                          <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-sm font-bold ${darkMode ? "bg-indigo-400/10 text-indigo-300" : "bg-indigo-50 text-indigo-600"}`}>
                            {studentName.trim().charAt(0).toUpperCase()}
                          </div>

                          <div className="min-w-0">
                            <p className={`break-words text-sm font-semibold ${headingClass}`}>
                              {studentName}
                            </p>

                            <p className={`mt-1 text-xs ${mutedText}`}>
                              Student ID: {fee.student_id ?? "—"}
                            </p>
                          </div>
                        </div>

                        <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${statusStyles(fee.status)}`}>
                          {fee.status || "Unknown"}
                        </span>
                      </div>

                      <div className={`mt-4 flex items-end justify-between gap-3 border-t pt-3 ${darkMode ? "border-slate-800" : "border-slate-200"}`}>
                        <div>
                          <p className={`text-xs ${mutedText}`}>Amount</p>
                          <p className={`mt-1 text-lg font-bold ${headingClass}`}>
                            {formatAmount(fee.amount)}
                          </p>
                        </div>

                        <div className="text-right">
                          <p className={`text-xs ${mutedText}`}>Payment date</p>
                          <p className={`mt-1 text-sm font-medium ${headingClass}`}>
                            {formatDate(fee.payment_date)}
                          </p>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>

              {/* Desktop table */}
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full min-w-[700px] text-left text-sm">
                  <thead className={darkMode ? "bg-slate-950/70 text-slate-400" : "bg-slate-50 text-slate-500"}>
                    <tr className="text-xs font-semibold uppercase tracking-wider">
                      <th className="px-6 py-3.5">Student</th>
                      <th className="px-6 py-3.5">Student ID</th>
                      <th className="px-6 py-3.5">Amount</th>
                      <th className="px-6 py-3.5">Payment date</th>
                      <th className="px-6 py-3.5">Status</th>
                    </tr>
                  </thead>

                  <tbody className={`divide-y ${darkMode ? "divide-slate-800" : "divide-slate-100"}`}>
                    {filteredFees.map((fee, index) => {
                      const studentName = getStudentName(fee, students);

                      return (
                        <tr
                          key={fee.id ?? `${fee.student_id}-${fee.payment_date}-${index}`}
                          className={`transition-colors ${darkMode ? "hover:bg-slate-800/40" : "hover:bg-slate-50"}`}
                        >
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-3">
                              <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-sm font-bold ${darkMode ? "bg-indigo-400/10 text-indigo-300" : "bg-indigo-50 text-indigo-600"}`}>
                                {studentName.trim().charAt(0).toUpperCase()}
                              </div>

                              <span className={`font-semibold ${headingClass}`}>
                                {studentName}
                              </span>
                            </div>
                          </td>

                          <td className={`px-6 py-4 ${mutedText}`}>
                            #{fee.student_id ?? "—"}
                          </td>

                          <td className={`px-6 py-4 font-semibold ${headingClass}`}>
                            {formatAmount(fee.amount)}
                          </td>

                          <td className={`px-6 py-4 ${mutedText}`}>
                            <span className="inline-flex items-center gap-2">
                              <CalendarDays size={14} />
                              {formatDate(fee.payment_date)}
                            </span>
                          </td>

                          <td className="px-6 py-4">
                            <span className={`inline-flex items-center gap-2 rounded-full px-2.5 py-1 text-xs font-semibold ${statusStyles(fee.status)}`}>
                              <span className={`h-1.5 w-1.5 rounded-full ${fee.status === "Paid" ? "bg-emerald-500" : fee.status === "Pending" ? "bg-amber-500" : "bg-slate-400"}`} />
                              {fee.status || "Unknown"}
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

          <footer className={`flex flex-col gap-1 border-t px-5 py-3.5 text-xs sm:flex-row sm:items-center sm:justify-between sm:px-6 ${darkMode ? "border-slate-800 text-slate-500" : "border-slate-100 text-slate-400"}`}>
            <span>EduNexus · Fee management</span>
            <span>
              Showing {filteredFees.length} of {fees.length} records
            </span>
          </footer>
        </section>
      </div>
    </div>
  );
}

export default Fees;