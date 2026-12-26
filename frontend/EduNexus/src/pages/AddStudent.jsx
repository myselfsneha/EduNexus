
import { useEffect, useState } from "react";
import { toast } from "react-toastify";
import {
  UserRound,
  Mail,
  BookOpen,
  CalendarDays,
  Phone,
  UserPlus,
  Save,
  X,
  LoaderCircle,
  ArrowRight,
  CheckCircle2,
  GraduationCap,
} from "lucide-react";

import API from "../api";
import { useTheme } from "../context/ThemeContext";

const EMPTY_FORM = {
  name: "",
  email: "",
  course: "",
  year: "",
  phone: "",
};

const FIELDS = [
  {
    name: "name",
    label: "Full name",
    placeholder: "e.g. Aditi Sharma",
    icon: UserRound,
    type: "text",
    autoComplete: "name",
    maxLength: 100,
  },
  {
    name: "email",
    label: "Email address",
    placeholder: "student@example.com",
    icon: Mail,
    type: "email",
    autoComplete: "email",
    maxLength: 150,
  },
  {
    name: "course",
    label: "Course",
    placeholder: "e.g. Computer Science",
    icon: BookOpen,
    type: "text",
    maxLength: 120,
  },
  {
    name: "year",
    label: "Academic year",
    placeholder: "Enter year (e.g. 1)",
    icon: CalendarDays,
    type: "number",
    min: 1,
    step: 1,
  },
  {
    name: "phone",
    label: "Phone number",
    placeholder: "Enter phone number",
    icon: Phone,
    type: "tel",
    autoComplete: "tel",
    maxLength: 20,
  },
];

function AddStudent({
  editingStudent,
  setEditingStudent,
  fetchStudents,
}) {
  const { darkMode } = useTheme();
  const role = localStorage.getItem("role");
  const isEditing = Boolean(editingStudent);

  const [form, setForm] = useState({ ...EMPTY_FORM });
  const [submitting, setSubmitting] = useState(false);

  const styles = {
    heading: darkMode ? "text-slate-100" : "text-slate-900",
    muted: darkMode ? "text-slate-400" : "text-slate-500",
    label: darkMode ? "text-slate-300" : "text-slate-700",
    input: darkMode
      ? "border-slate-700 bg-slate-950 text-slate-100 placeholder:text-slate-500 focus:border-indigo-400"
      : "border-slate-200 bg-white text-slate-900 placeholder:text-slate-400 focus:border-indigo-500",
    icon: darkMode ? "text-slate-500" : "text-slate-400",
    border: darkMode ? "border-slate-800" : "border-slate-100",
    surface: darkMode
      ? "border-slate-800 bg-slate-900"
      : "border-slate-200 bg-white",
  };

  useEffect(() => {
    if (editingStudent) {
      setForm({
        name: editingStudent.name ?? "",
        email: editingStudent.email ?? "",
        course: editingStudent.course ?? "",
        year: editingStudent.year ?? "",
        phone: editingStudent.phone ?? "",
      });
    } else {
      setForm({ ...EMPTY_FORM });
    }
  }, [editingStudent]);

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const resetForm = () => {
    setForm({ ...EMPTY_FORM });
    setEditingStudent(null);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (submitting) return;

    const trimmedForm = {
      name: form.name.trim(),
      email: form.email.trim(),
      course: form.course.trim(),
      year: form.year,
      phone: form.phone.trim(),
    };

    if (
      !trimmedForm.name ||
      !trimmedForm.email ||
      !trimmedForm.course ||
      !trimmedForm.year ||
      !trimmedForm.phone
    ) {
      toast.error("Please complete all student fields.");
      return;
    }

    if (
      !Number.isInteger(Number(trimmedForm.year)) ||
      Number(trimmedForm.year) < 1
    ) {
      toast.error("Please enter a valid academic year.");
      return;
    }

    setSubmitting(true);

    try {
      if (isEditing) {
        await API.put(
          `/students/${editingStudent.id}`,
          trimmedForm
        );

        toast.success("Student updated successfully.");
        setEditingStudent(null);
      } else {
        await API.post("/students", trimmedForm);
        toast.success("Student added successfully.");
      }

      setForm({ ...EMPTY_FORM });

      if (fetchStudents) {
        await fetchStudents();
      }
    } catch (error) {
      console.error("Unable to save student:", error);

      toast.error(
        error.response?.data?.message ||
          "Unable to save student. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (role !== "admin") {
    return null;
  }

  return (
    <section className="w-full">
      {/* Form introduction */}
      <div className="mb-6 flex items-start gap-3">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
          {isEditing ? (
            <Save size={20} />
          ) : (
            <UserPlus size={20} />
          )}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className={`text-base font-bold ${styles.heading}`}>
              {isEditing ? "Update student" : "Add a student"}
            </h3>

            {isEditing && (
              <span className="rounded-full bg-amber-50 px-2 py-1 text-[10px] font-semibold text-amber-700 dark:bg-amber-400/10 dark:text-amber-300">
                Editing
              </span>
            )}
          </div>

          <p className={`mt-1 text-xs leading-5 ${styles.muted}`}>
            {isEditing
              ? "Update the academic and contact information for this student."
              : "Create a student record by entering their details below."}
          </p>
        </div>

        {isEditing && (
          <button
            type="button"
            onClick={resetForm}
            disabled={submitting}
            aria-label="Cancel editing"
            title="Cancel editing"
            className={`rounded-lg p-2 transition hover:bg-slate-500/10 disabled:cursor-not-allowed disabled:opacity-40 ${styles.muted}`}
          >
            <X size={18} />
          </button>
        )}
      </div>

      {/* Student form */}
      <form onSubmit={handleSubmit} className="space-y-4">
        {FIELDS.map((field) => {
          const Icon = field.icon;

          return (
            <div key={field.name}>
              <label
                htmlFor={`student-${field.name}`}
                className={`mb-2 block text-xs font-semibold ${styles.label}`}
              >
                {field.label}
                <span className="ml-1 text-rose-500">*</span>
              </label>

              <div className="relative">
                <Icon
                  size={16}
                  aria-hidden="true"
                  className={`pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 ${styles.icon}`}
                />

                <input
                  id={`student-${field.name}`}
                  name={field.name}
                  type={field.type}
                  value={form[field.name]}
                  onChange={handleChange}
                  placeholder={field.placeholder}
                  autoComplete={field.autoComplete}
                  min={field.min}
                  step={field.step}
                  maxLength={field.maxLength}
                  required
                  disabled={submitting}
                  className={`w-full rounded-xl border py-3 pl-10 pr-3 text-sm outline-none transition focus:ring-4 focus:ring-indigo-500/10 disabled:cursor-not-allowed disabled:opacity-60 ${styles.input}`}
                />
              </div>
            </div>
          );
        })}

        {/* Form actions */}
        <div className={`space-y-2 border-t pt-5 ${styles.border}`}>
          <button
            type="submit"
            disabled={submitting}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 focus:outline-none focus:ring-4 focus:ring-indigo-500/20 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? (
              <>
                <LoaderCircle
                  size={17}
                  className="animate-spin"
                />
                Saving student...
              </>
            ) : (
              <>
                {isEditing ? (
                  <Save size={17} />
                ) : (
                  <UserPlus size={17} />
                )}

                {isEditing ? "Save changes" : "Add student"}
                <ArrowRight size={15} />
              </>
            )}
          </button>

          {isEditing && (
            <button
              type="button"
              onClick={resetForm}
              disabled={submitting}
              className={`w-full rounded-xl border px-4 py-2.5 text-sm font-semibold transition hover:bg-slate-500/5 disabled:cursor-not-allowed disabled:opacity-50 ${styles.border} ${styles.label}`}
            >
              Cancel editing
            </button>
          )}
        </div>
      </form>

      {/* Information footer */}
      <div
        className={`mt-5 flex items-start gap-2.5 rounded-xl border p-3 ${styles.surface}`}
      >
        <div className="mt-0.5 shrink-0 text-indigo-500">
          {isEditing ? (
            <CheckCircle2 size={16} />
          ) : (
            <GraduationCap size={17} />
          )}
        </div>

        <p className={`text-[11px] leading-5 ${styles.muted}`}>
          {isEditing
            ? "Your changes will be saved to the existing student record."
            : "Student information is stored in your EduNexus academic records."}
          {" "}All fields are required.
        </p>
      </div>
    </section>
  );
}

export default AddStudent;