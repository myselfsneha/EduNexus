
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  CalendarDays,
  Clock3,
  BookOpen,
  Users,
  DoorOpen,
  Plus,
  RefreshCw,
  Search,
  Pencil,
  Trash2,
  X,
  Check,
  AlertCircle,
  CheckCircle2,
  Building2,
  GraduationCap,
  CalendarPlus,
} from "lucide-react";
import API from "../api";

const emptyForm = {
  course_id: "",
  subject_id: "",
  teacher_id: "",
  classroom_id: "",
  day_of_week: "Monday",
  start_time: "09:00",
  end_time: "10:00",
};

const daysOfWeek = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500 dark:disabled:bg-slate-900";

const labelClass =
  "mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300";

function getError(error) {
  return (
    error.response?.data?.message ||
    error.message ||
    "Something went wrong. Please try again."
  );
}

function formatTime(time) {
  if (!time) return "";
  const [hours, minutes] = time.split(":").map(Number);
  const suffix = hours >= 12 ? "PM" : "AM";
  const hour = hours % 12 || 12;
  return `${hour}:${String(minutes).padStart(2, "0")} ${suffix}`;
}

function SectionHeading({ eyebrow, title, description, action }) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
      <div>
        {eyebrow && (
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-indigo-600 dark:text-indigo-400">
            {eyebrow}
          </p>
        )}
        <h2 className="mt-1 text-lg font-semibold tracking-tight text-slate-900 dark:text-white">
          {title}
        </h2>
        {description && (
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {description}
          </p>
        )}
      </div>
      {action}
    </div>
  );
}

function StatCard({ label, value, icon: Icon, accent }) {
  const accents = {
    indigo:
      "bg-indigo-50 text-indigo-600 dark:bg-indigo-500/10 dark:text-indigo-400",
    teal: "bg-teal-50 text-teal-700 dark:bg-teal-500/10 dark:text-teal-400",
    blue: "bg-sky-50 text-sky-700 dark:bg-sky-500/10 dark:text-sky-400",
    slate: "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300",
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm shadow-slate-200/30 dark:border-slate-800 dark:bg-slate-950 dark:shadow-none">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
          {label}
        </p>
        <span
          className={`flex h-10 w-10 items-center justify-center rounded-xl ${accents[accent]}`}
        >
          <Icon size={19} strokeWidth={1.8} />
        </span>
      </div>
      <p className="mt-4 text-3xl font-semibold tracking-tight text-slate-900 dark:text-white">
        {value}
      </p>
    </div>
  );
}

function FormField({ label, children, hint }) {
  return (
    <div className="min-w-0">
      <label className={labelClass}>{label}</label>
      {children}
      {hint && (
        <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
          {hint}
        </p>
      )}
    </div>
  );
}

export default function Timetable() {
  const [options, setOptions] = useState({
    courses: [],
    subjects: [],
    faculty: [],
    classrooms: [],
    days: daysOfWeek,
  });

  const [entries, setEntries] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [search, setSearch] = useState("");
  const [selectedDay, setSelectedDay] = useState("All");

  const [showSubjectForm, setShowSubjectForm] = useState(false);
  const [showRoomForm, setShowRoomForm] = useState(false);
  const [subjectForm, setSubjectForm] = useState({
    course_id: "",
    name: "",
  });
  const [roomForm, setRoomForm] = useState({
    room_number: "",
    building: "",
    capacity: "40",
  });
  const [creatingResource, setCreatingResource] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const [optionsResponse, timetableResponse] = await Promise.all([
        API.get("/timetables/options"),
        API.get("/timetables"),
      ]);

      setOptions(optionsResponse.data.data);
      setEntries(timetableResponse.data.data || []);
    } catch (err) {
      setError(getError(err));
    } finally {
      setLoading(false);
    }
  }, []);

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

  const availableSubjects = useMemo(
    () =>
      options.subjects.filter(
        (subject) => String(subject.course_id) === String(form.course_id)
      ),
    [options.subjects, form.course_id]
  );

  const filteredEntries = useMemo(() => {
    const query = search.trim().toLowerCase();

    return entries.filter((entry) => {
      const matchesDay =
        selectedDay === "All" || entry.day_of_week === selectedDay;

      const searchable = [
        entry.course_name,
        entry.subject_name,
        entry.teacher_name,
        entry.room_number,
        entry.building,
        entry.employee_code,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return matchesDay && searchable.includes(query);
    });
  }, [entries, search, selectedDay]);

  const stats = useMemo(
    () => ({
      total: entries.length,
      courses: new Set(entries.map((entry) => entry.course_id)).size,
      faculty: new Set(entries.map((entry) => entry.teacher_id)).size,
      rooms: new Set(
        entries.map((entry) => entry.classroom_id).filter(Boolean)
      ).size,
    }),
    [entries]
  );

  function updateForm(field, value) {
    setForm((current) => {
      const next = { ...current, [field]: value };

      if (field === "course_id") {
        next.subject_id = "";
      }

      return next;
    });
  }

  function resetForm() {
    setForm(emptyForm);
    setEditingId(null);
  }

  function startEdit(entry) {
    setForm({
      course_id: String(entry.course_id),
      subject_id: String(entry.subject_id),
      teacher_id: String(entry.teacher_id),
      classroom_id: entry.classroom_id
        ? String(entry.classroom_id)
        : "",
      day_of_week: entry.day_of_week,
      start_time: entry.start_time?.slice(0, 5) || "09:00",
      end_time: entry.end_time?.slice(0, 5) || "10:00",
    });

    setEditingId(entry.id);
    setError("");
    setNotice("");
    setShowSubjectForm(false);
    setShowRoomForm(false);

    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function handleSave(event) {
    event.preventDefault();
    setError("");
    setNotice("");

    if (
      !form.course_id ||
      !form.subject_id ||
      !form.teacher_id ||
      !form.day_of_week ||
      !form.start_time ||
      !form.end_time
    ) {
      setError("Please complete all required fields.");
      return;
    }

    if (form.start_time >= form.end_time) {
      setError("End time must be later than start time.");
      return;
    }

    setSaving(true);

    try {
      const payload = {
        ...form,
        classroom_id: form.classroom_id || null,
      };

      if (editingId !== null) {
        await API.put(`/timetables/${editingId}`, payload);
        setNotice("Timetable entry updated successfully.");
      } else {
        await API.post("/timetables", payload);
        setNotice("Class scheduled successfully.");
      }

      resetForm();
      await loadData();
    } catch (err) {
      setError(getError(err));
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(entry) {
    const confirmed = window.confirm(
      `Delete the ${entry.subject_name} class for ${entry.course_name} on ${entry.day_of_week}?`
    );

    if (!confirmed) return;

    setError("");
    setNotice("");

    try {
      await API.delete(`/timetables/${entry.id}`);

      if (editingId === entry.id) resetForm();

      setNotice("Timetable entry deleted successfully.");
      await loadData();
    } catch (err) {
      setError(getError(err));
    }
  }

  async function handleAddSubject(event) {
    event.preventDefault();
    setError("");
    setNotice("");

    if (!subjectForm.course_id || !subjectForm.name.trim()) {
      setError("Select a course and enter a subject name.");
      return;
    }

    setCreatingResource(true);

    try {
      const response = await API.post("/timetables/subjects", {
        course_id: subjectForm.course_id,
        name: subjectForm.name.trim(),
      });

      const created = response.data.data;

      setOptions((current) => ({
        ...current,
        subjects: [...current.subjects, created].sort((a, b) =>
          a.name.localeCompare(b.name)
        ),
      }));

      setForm((current) => ({
        ...current,
        course_id: String(created.course_id),
        subject_id: String(created.id),
      }));

      setSubjectForm({ course_id: "", name: "" });
      setShowSubjectForm(false);
      setNotice("Subject added. You can now schedule its classes.");
    } catch (err) {
      setError(getError(err));
    } finally {
      setCreatingResource(false);
    }
  }

  async function handleAddClassroom(event) {
    event.preventDefault();
    setError("");
    setNotice("");

    if (!roomForm.room_number.trim() || Number(roomForm.capacity) <= 0) {
      setError("Enter a room number and a positive capacity.");
      return;
    }

    setCreatingResource(true);

    try {
      const response = await API.post("/timetables/classrooms", {
        ...roomForm,
        room_number: roomForm.room_number.trim(),
        building: roomForm.building.trim(),
        capacity: Number(roomForm.capacity),
      });

      const created = response.data.data;

      setOptions((current) => ({
        ...current,
        classrooms: [...current.classrooms, created].sort((a, b) =>
          a.room_number.localeCompare(b.room_number)
        ),
      }));

      setForm((current) => ({
        ...current,
        classroom_id: String(created.id),
      }));

      setRoomForm({
        room_number: "",
        building: "",
        capacity: "40",
      });

      setShowRoomForm(false);
      setNotice("Classroom added successfully.");
    } catch (err) {
      setError(getError(err));
    } finally {
      setCreatingResource(false);
    }
  }

  const cardClass =
    "rounded-2xl border border-slate-200 bg-white shadow-sm shadow-slate-200/30 dark:border-slate-800 dark:bg-slate-950 dark:shadow-none";

  const fieldActions = (
    <div className="flex flex-wrap gap-2">
      <button
        type="button"
        onClick={() => {
          setShowSubjectForm((current) => !current);
          setShowRoomForm(false);
        }}
        className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
      >
        <BookOpen size={16} />
        Add subject
      </button>
      <button
        type="button"
        onClick={() => {
          setShowRoomForm((current) => !current);
          setShowSubjectForm(false);
        }}
        className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
      >
        <Building2 size={16} />
        Add classroom
      </button>
    </div>
  );

  return (
    <main className="min-h-screen bg-[#f5f7fb] px-4 py-6 text-slate-900 dark:bg-slate-950 dark:text-slate-100 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-[1440px] space-y-6">
        <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2 text-sm font-medium text-indigo-600 dark:text-indigo-400">
              <CalendarDays size={16} />
              Academic operations
            </div>
            <h1 className="mt-2 text-2xl font-semibold tracking-tight text-slate-950 dark:text-white sm:text-3xl">
              Timetable management
            </h1>
            <p className="mt-1.5 max-w-2xl text-sm leading-6 text-slate-500 dark:text-slate-400">
              Organise weekly classes, coordinate faculty assignments and
              manage classroom availability.
            </p>
          </div>

          <button
            type="button"
            onClick={loadData}
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 self-start rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 sm:self-center"
          >
            <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
            Refresh schedule
          </button>
        </header>

        {error && (
          <div
            role="alert"
            className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900/70 dark:bg-rose-950/30 dark:text-rose-300"
          >
            <AlertCircle size={18} className="mt-0.5 shrink-0" />
            <div>
              <p className="font-semibold">Unable to complete the action</p>
              <p className="mt-0.5">{error}</p>
            </div>
            <button
              type="button"
              onClick={() => setError("")}
              aria-label="Dismiss error"
              className="ml-auto rounded-lg p-1 hover:bg-rose-100 dark:hover:bg-rose-900/40"
            >
              <X size={16} />
            </button>
          </div>
        )}

        {notice && !error && (
          <div
            role="status"
            className="flex items-center gap-3 rounded-xl border border-teal-200 bg-teal-50 px-4 py-3 text-sm text-teal-800 dark:border-teal-900/70 dark:bg-teal-950/30 dark:text-teal-300"
          >
            <CheckCircle2 size={18} className="shrink-0" />
            <span>{notice}</span>
            <button
              type="button"
              onClick={() => setNotice("")}
              aria-label="Dismiss notification"
              className="ml-auto rounded-lg p-1 hover:bg-teal-100 dark:hover:bg-teal-900/40"
            >
              <X size={16} />
            </button>
          </div>
        )}

        <section className="grid grid-cols-2 gap-3 xl:grid-cols-4">
          <StatCard
            label="Scheduled classes"
            value={stats.total}
            icon={CalendarDays}
            accent="indigo"
          />
          <StatCard
            label="Courses represented"
            value={stats.courses}
            icon={GraduationCap}
            accent="blue"
          />
          <StatCard
            label="Faculty assigned"
            value={stats.faculty}
            icon={Users}
            accent="teal"
          />
          <StatCard
            label="Rooms in use"
            value={stats.rooms}
            icon={DoorOpen}
            accent="slate"
          />
        </section>

        <section className={`${cardClass} overflow-hidden`}>
          <div className="flex flex-col gap-3 border-b border-slate-100 px-5 py-5 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <div>
              <div className="flex items-center gap-2">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/10 dark:text-indigo-400">
                  <CalendarPlus size={18} />
                </span>
                <h2 className="text-lg font-semibold tracking-tight">
                  {editingId !== null
                    ? "Edit class schedule"
                    : "Schedule a class"}
                </h2>
              </div>
              <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                Set the course, subject, faculty member, room and class timing.
              </p>
            </div>
            {fieldActions}
          </div>

          <form onSubmit={handleSave} className="space-y-5 p-5 sm:p-6">
            <div className="grid gap-x-5 gap-y-4 sm:grid-cols-2 xl:grid-cols-3">
              <FormField label="Course *">
                <select
                  className={inputClass}
                  value={form.course_id}
                  onChange={(event) =>
                    updateForm("course_id", event.target.value)
                  }
                  required
                >
                  <option value="">Select course</option>
                  {options.courses.map((course) => (
                    <option key={course.id} value={course.id}>
                      {course.name}
                    </option>
                  ))}
                </select>
              </FormField>

              <FormField
                label="Subject *"
                hint={
                  form.course_id && availableSubjects.length === 0
                    ? "No subjects for this course yet. Add one using the button above."
                    : undefined
                }
              >
                <select
                  className={inputClass}
                  value={form.subject_id}
                  onChange={(event) =>
                    updateForm("subject_id", event.target.value)
                  }
                  disabled={!form.course_id}
                  required
                >
                  <option value="">Select subject</option>
                  {availableSubjects.map((subject) => (
                    <option key={subject.id} value={subject.id}>
                      {subject.name}
                    </option>
                  ))}
                </select>
              </FormField>

              <FormField
                label="Faculty *"
                hint={
                  options.faculty.length === 0
                    ? "Add an active faculty member before scheduling."
                    : undefined
                }
              >
                <select
                  className={inputClass}
                  value={form.teacher_id}
                  onChange={(event) =>
                    updateForm("teacher_id", event.target.value)
                  }
                  required
                >
                  <option value="">Select faculty member</option>
                  {options.faculty.map((person) => (
                    <option key={person.id} value={person.id}>
                      {person.name}
                      {person.employee_code
                        ? ` (${person.employee_code})`
                        : ""}
                    </option>
                  ))}
                </select>
              </FormField>

              <FormField label="Classroom">
                <select
                  className={inputClass}
                  value={form.classroom_id}
                  onChange={(event) =>
                    updateForm("classroom_id", event.target.value)
                  }
                >
                  <option value="">No classroom assigned</option>
                  {options.classrooms.map((room) => (
                    <option key={room.id} value={room.id}>
                      {room.room_number}
                      {room.building ? ` · ${room.building}` : ""}
                      {room.capacity ? ` · ${room.capacity} seats` : ""}
                    </option>
                  ))}
                </select>
              </FormField>

              <FormField label="Day of the week *">
                <select
                  className={inputClass}
                  value={form.day_of_week}
                  onChange={(event) =>
                    updateForm("day_of_week", event.target.value)
                  }
                  required
                >
                  {options.days.map((day) => (
                    <option key={day} value={day}>
                      {day}
                    </option>
                  ))}
                </select>
              </FormField>

              <div className="grid grid-cols-2 gap-3">
                <FormField label="Start time *">
                  <input
                    className={inputClass}
                    type="time"
                    value={form.start_time}
                    onChange={(event) =>
                      updateForm("start_time", event.target.value)
                    }
                    required
                  />
                </FormField>
                <FormField label="End time *">
                  <input
                    className={inputClass}
                    type="time"
                    value={form.end_time}
                    onChange={(event) =>
                      updateForm("end_time", event.target.value)
                    }
                    required
                  />
                </FormField>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-5 dark:border-slate-800">
              <button
                type="submit"
                disabled={saving || loading}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm shadow-indigo-600/15 transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {saving ? (
                  <RefreshCw size={16} className="animate-spin" />
                ) : (
                  <Check size={16} />
                )}
                {saving
                  ? "Saving..."
                  : editingId !== null
                    ? "Save changes"
                    : "Schedule class"}
              </button>

              {editingId !== null && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-900"
                >
                  <X size={16} />
                  Cancel edit
                </button>
              )}
            </div>
          </form>

          {showSubjectForm && (
            <form
              onSubmit={handleAddSubject}
              className="border-t border-slate-200 bg-slate-50/80 p-5 dark:border-slate-800 dark:bg-slate-900/40 sm:p-6"
            >
              <div className="mb-4 flex items-center justify-between gap-3">
                <div>
                  <h3 className="font-semibold">Add a subject</h3>
                  <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                    Register a subject under an existing course.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowSubjectForm(false)}
                  aria-label="Close subject form"
                  className="rounded-lg p-2 text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-800"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <FormField label="Course *">
                  <select
                    className={inputClass}
                    value={subjectForm.course_id}
                    onChange={(event) =>
                      setSubjectForm((current) => ({
                        ...current,
                        course_id: event.target.value,
                      }))
                    }
                    required
                  >
                    <option value="">Select course</option>
                    {options.courses.map((course) => (
                      <option key={course.id} value={course.id}>
                        {course.name}
                      </option>
                    ))}
                  </select>
                </FormField>

                <FormField label="Subject name *">
                  <input
                    className={inputClass}
                    value={subjectForm.name}
                    onChange={(event) =>
                      setSubjectForm((current) => ({
                        ...current,
                        name: event.target.value,
                      }))
                    }
                    placeholder="e.g. Computer Networks"
                    maxLength={255}
                    required
                  />
                </FormField>
              </div>

              <button
                type="submit"
                disabled={creatingResource}
                className="mt-4 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-50"
              >
                <Plus size={16} />
                {creatingResource ? "Adding subject..." : "Create subject"}
              </button>
            </form>
          )}

          {showRoomForm && (
            <form
              onSubmit={handleAddClassroom}
              className="border-t border-slate-200 bg-slate-50/80 p-5 dark:border-slate-800 dark:bg-slate-900/40 sm:p-6"
            >
              <div className="mb-4 flex items-center justify-between gap-3">
                <div>
                  <h3 className="font-semibold">Register a classroom</h3>
                  <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                    Add a room to the classroom directory.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowRoomForm(false)}
                  aria-label="Close classroom form"
                  className="rounded-lg p-2 text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-800"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <FormField label="Room number *">
                  <input
                    className={inputClass}
                    value={roomForm.room_number}
                    onChange={(event) =>
                      setRoomForm((current) => ({
                        ...current,
                        room_number: event.target.value,
                      }))
                    }
                    placeholder="e.g. Lab-101"
                    maxLength={50}
                    required
                  />
                </FormField>

                <FormField label="Building">
                  <input
                    className={inputClass}
                    value={roomForm.building}
                    onChange={(event) =>
                      setRoomForm((current) => ({
                        ...current,
                        building: event.target.value,
                      }))
                    }
                    placeholder="e.g. Block A"
                    maxLength={100}
                  />
                </FormField>

                <FormField label="Capacity *">
                  <input
                    className={inputClass}
                    type="number"
                    min="1"
                    step="1"
                    value={roomForm.capacity}
                    onChange={(event) =>
                      setRoomForm((current) => ({
                        ...current,
                        capacity: event.target.value,
                      }))
                    }
                    required
                  />
                </FormField>
              </div>

              <button
                type="submit"
                disabled={creatingResource}
                className="mt-4 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-50"
              >
                <Plus size={16} />
                {creatingResource ? "Adding classroom..." : "Create classroom"}
              </button>
            </form>
          )}
        </section>

        <section className={`${cardClass} overflow-hidden`}>
          <div className="flex flex-col gap-4 border-b border-slate-100 p-5 dark:border-slate-800 sm:p-6">
            <SectionHeading
              eyebrow="Class overview"
              title="Weekly schedule"
              description={`${filteredEntries.length} ${
                filteredEntries.length === 1 ? "class" : "classes"
              } displayed`}
            />

            <div className="relative w-full sm:max-w-sm">
              <Search
                size={17}
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                className={`${inputClass} pl-10`}
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search course, subject or faculty"
                aria-label="Search timetable"
              />
            </div>
          </div>

          <div className="flex gap-2 overflow-x-auto border-b border-slate-100 px-5 py-3 dark:border-slate-800 sm:px-6">
            {["All", ...options.days].map((day) => {
              const active = selectedDay === day;

              return (
                <button
                  key={day}
                  type="button"
                  onClick={() => setSelectedDay(day)}
                  aria-pressed={active}
                  className={`shrink-0 rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                    active
                      ? "bg-indigo-600 text-white shadow-sm"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
                  }`}
                >
                  {day}
                </button>
              );
            })}
          </div>

          {loading ? (
            <div className="flex flex-col items-center justify-center px-5 py-16 text-center">
              <RefreshCw
                size={22}
                className="animate-spin text-indigo-500"
              />
              <p className="mt-3 text-sm font-medium text-slate-600 dark:text-slate-300">
                Loading timetable
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Fetching your schedule and academic resources.
              </p>
            </div>
          ) : filteredEntries.length === 0 ? (
            <div className="px-5 py-16 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-500 dark:bg-slate-900 dark:text-slate-400">
                <CalendarDays size={22} />
              </div>
              <h3 className="mt-4 text-base font-semibold text-slate-900 dark:text-white">
                No classes found
              </h3>
              <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-slate-500 dark:text-slate-400">
                {entries.length === 0
                  ? "Your timetable is empty. Add a subject and schedule your first class above."
                  : "No classes match the selected day or search term. Try adjusting your filters."}
              </p>
              {entries.length > 0 && (search || selectedDay !== "All") && (
                <button
                  type="button"
                  onClick={() => {
                    setSearch("");
                    setSelectedDay("All");
                  }}
                  className="mt-4 text-sm font-semibold text-indigo-600 hover:text-indigo-700 dark:text-indigo-400"
                >
                  Clear filters
                </button>
              )}
            </div>
          ) : (
            <>
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full min-w-[850px] text-left text-sm">
                  <thead className="bg-slate-50/80 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:bg-slate-900/60 dark:text-slate-400">
                    <tr>
                      <th className="px-6 py-4">Day &amp; time</th>
                      <th className="px-6 py-4">Course / subject</th>
                      <th className="px-6 py-4">Faculty</th>
                      <th className="px-6 py-4">Classroom</th>
                      <th className="px-6 py-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {filteredEntries.map((entry) => (
                      <tr
                        key={entry.id}
                        className="transition hover:bg-slate-50/70 dark:hover:bg-slate-900/40"
                      >
                        <td className="px-6 py-4">
                          <p className="font-semibold text-slate-800 dark:text-slate-100">
                            {entry.day_of_week}
                          </p>
                          <div className="mt-1 flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                            <Clock3 size={13} />
                            {formatTime(entry.start_time)} –{" "}
                            {formatTime(entry.end_time)}
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <p className="font-semibold text-slate-800 dark:text-slate-100">
                            {entry.subject_name}
                          </p>
                          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                            {entry.course_name}
                          </p>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-2.5">
                            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-teal-50 text-xs font-semibold text-teal-700 dark:bg-teal-500/10 dark:text-teal-400">
                              {entry.teacher_name?.charAt(0)?.toUpperCase() ||
                                "F"}
                            </span>
                            <div>
                              <p className="font-medium text-slate-800 dark:text-slate-200">
                                {entry.teacher_name}
                              </p>
                              {entry.employee_code && (
                                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                                  {entry.employee_code}
                                </p>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          {entry.room_number ? (
                            <>
                              <p className="font-medium text-slate-800 dark:text-slate-200">
                                {entry.room_number}
                              </p>
                              {entry.building && (
                                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                                  {entry.building}
                                </p>
                              )}
                            </>
                          ) : (
                            <span className="inline-flex rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                              Not assigned
                            </span>
                          )}
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => startEdit(entry)}
                              aria-label={`Edit ${entry.subject_name}`}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700 dark:border-slate-700 dark:text-slate-300 dark:hover:border-indigo-900 dark:hover:bg-indigo-500/10 dark:hover:text-indigo-300"
                            >
                              <Pencil size={13} />
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDelete(entry)}
                              aria-label={`Delete ${entry.subject_name}`}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 dark:border-slate-700 dark:text-slate-300 dark:hover:border-rose-900 dark:hover:bg-rose-500/10 dark:hover:text-rose-300"
                            >
                              <Trash2 size={13} />
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="space-y-3 p-4 md:hidden">
                {filteredEntries.map((entry) => (
                  <article
                    key={entry.id}
                    className="rounded-xl border border-slate-200 p-4 dark:border-slate-800"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-semibold text-slate-900 dark:text-white">
                          {entry.subject_name}
                        </p>
                        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                          {entry.course_name}
                        </p>
                      </div>
                      <span className="shrink-0 rounded-lg bg-indigo-50 px-2.5 py-1.5 text-xs font-semibold text-indigo-700 dark:bg-indigo-500/10 dark:text-indigo-300">
                        {entry.day_of_week}
                      </span>
                    </div>

                    <div className="mt-4 grid grid-cols-2 gap-3 border-t border-slate-100 pt-3 dark:border-slate-800">
                      <div>
                        <p className="text-xs text-slate-400">Time</p>
                        <p className="mt-1 flex items-center gap-1.5 text-sm font-medium text-slate-700 dark:text-slate-200">
                          <Clock3 size={14} className="text-slate-400" />
                          {formatTime(entry.start_time)} –{" "}
                          {formatTime(entry.end_time)}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-slate-400">Faculty</p>
                        <p className="mt-1 text-sm font-medium text-slate-700 dark:text-slate-200">
                          {entry.teacher_name}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-slate-400">Classroom</p>
                        <p className="mt-1 text-sm font-medium text-slate-700 dark:text-slate-200">
                          {entry.room_number || "Not assigned"}
                        </p>
                        {entry.building && (
                          <p className="text-xs text-slate-500">
                            {entry.building}
                          </p>
                        )}
                      </div>
                      {entry.employee_code && (
                        <div>
                          <p className="text-xs text-slate-400">
                            Employee code
                          </p>
                          <p className="mt-1 text-sm font-medium text-slate-700 dark:text-slate-200">
                            {entry.employee_code}
                          </p>
                        </div>
                      )}
                    </div>

                    <div className="mt-4 flex gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                      <button
                        type="button"
                        onClick={() => startEdit(entry)}
                        className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg border border-slate-200 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-900"
                      >
                        <Pencil size={14} />
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(entry)}
                        className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg border border-rose-200 py-2 text-sm font-semibold text-rose-700 transition hover:bg-rose-50 dark:border-rose-900/70 dark:text-rose-300 dark:hover:bg-rose-950/30"
                      >
                        <Trash2 size={14} />
                        Delete
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            </>
          )}
        </section>

        <footer className="flex flex-col items-center justify-between gap-2 pb-2 text-xs text-slate-400 sm:flex-row">
          <span>EduNexus · Academic scheduling</span>
          <span>
            Timetable changes are managed through the academic administration
            system.
          </span>
        </footer>
      </div>
    </main>
  );
}