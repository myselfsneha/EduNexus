
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import {
  GraduationCap,
  Mail,
  LockKeyhole,
  ArrowRight,
  ShieldCheck,
  Layers3,
  CalendarCheck,
  Sparkles,
  Eye,
  EyeOff,
  CheckCircle2,
} from "lucide-react";

import API from "../api";

function Login() {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    email: "",
    password: "",
  });

  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((currentForm) => ({
      ...currentForm,
      [name]: value,
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (loading) return;

    setLoading(true);

    try {
      const response = await API.post("/auth/login", form);

      localStorage.setItem("token", response.data.token);

      const payload = JSON.parse(
        atob(response.data.token.split(".")[1])
      );

      localStorage.setItem("role", payload.role);

      toast.success("Welcome to EduNexus!");

      if (payload.role === "admin") {
        navigate("/admin");
      } else {
        navigate("/student");
      }
    } catch (error) {
      console.error("Login failed:", error);
      toast.error("Invalid email or password.");
    } finally {
      setLoading(false);
    }
  };

  const features = [
    {
      icon: Layers3,
      title: "One connected campus",
      description:
        "Keep academic tools and student information organised.",
    },
    {
      icon: CalendarCheck,
      title: "Better coordination",
      description:
        "Access the information you need in one workspace.",
    },
  ];

  return (
    <main className="relative flex min-h-screen overflow-hidden bg-[#f5f7fb] text-slate-900 dark:bg-[#080d1b] dark:text-slate-100">
      {/* Background decoration */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-40 dark:opacity-20"
        style={{
          backgroundImage:
            "radial-gradient(#94a3b8 0.7px, transparent 0.7px)",
          backgroundSize: "22px 22px",
        }}
      />

      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-40 -top-40 h-96 w-96 rounded-full bg-indigo-400/10 blur-3xl"
      />

      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-40 -right-40 h-96 w-96 rounded-full bg-teal-400/10 blur-3xl"
      />

      <div className="relative z-10 flex min-h-screen w-full flex-col">
        {/* Header */}
        <header className="flex items-center justify-between px-5 py-5 sm:px-8 lg:px-14">
          <Link
            to="/"
            className="flex items-center gap-3"
            aria-label="EduNexus home"
          >
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm shadow-indigo-600/20">
              <GraduationCap size={24} />
            </span>

            <span>
              <span className="block text-lg font-bold tracking-tight">
                Edu<span className="text-indigo-600 dark:text-indigo-400">Nexus</span>
              </span>

              <span className="block text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400">
                Campus coordination
              </span>
            </span>
          </Link>

          <div className="hidden items-center gap-2 rounded-full border border-slate-200 bg-white/80 px-4 py-2 text-xs font-medium text-slate-500 dark:border-slate-800 dark:bg-slate-900/80 dark:text-slate-400 sm:flex">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            Your academic workspace
          </div>
        </header>

        {/* Main layout */}
        <section className="mx-auto grid w-full max-w-[1350px] flex-1 items-center gap-12 px-5 pb-12 pt-5 sm:px-8 lg:grid-cols-[1.1fr_0.9fr] lg:gap-20 lg:px-14">
          {/* Brand panel */}
          <div className="mx-auto w-full max-w-2xl lg:mx-0">
            <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50 px-3.5 py-2 text-xs font-semibold text-indigo-700 dark:border-indigo-400/20 dark:bg-indigo-400/10 dark:text-indigo-300">
              <Sparkles size={14} />
              ONE PLATFORM. CONNECTED CAMPUS.
            </div>

            <h1 className="max-w-2xl text-4xl font-bold leading-tight tracking-tight sm:text-5xl lg:text-[3.5rem]">
              Your campus,
              <br />
              <span className="text-indigo-600 dark:text-indigo-400">
                better connected.
              </span>
            </h1>

            <p className="mt-6 max-w-xl text-base leading-8 text-slate-600 dark:text-slate-400 sm:text-lg">
              Less scattered work. More meaningful progress.
              Bring your academic journey together in one
              coordinated workspace.
            </p>

            {/* Feature cards */}
            <div className="mt-9 grid gap-3 sm:grid-cols-2">
              {features.map((feature) => {
                const Icon = feature.icon;

                return (
                  <article
                    key={feature.title}
                    className="rounded-2xl border border-slate-200 bg-white/80 p-5 transition hover:border-indigo-200 hover:shadow-sm dark:border-slate-800 dark:bg-slate-900/70 dark:hover:border-indigo-400/30"
                  >
                    <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
                      <Icon size={20} />
                    </div>

                    <h2 className="font-semibold text-slate-900 dark:text-slate-100">
                      {feature.title}
                    </h2>

                    <p className="mt-2 text-sm leading-6 text-slate-500 dark:text-slate-400">
                      {feature.description}
                    </p>
                  </article>
                );
              })}
            </div>

            {/* Trust note */}
            <div className="mt-8 flex items-center gap-3 text-sm text-slate-500 dark:text-slate-400">
              <ShieldCheck size={18} className="shrink-0 text-teal-600 dark:text-teal-400" />
              A dedicated space for your academic journey.
            </div>

            {/* Product identity */}
            <div className="mt-10 hidden max-w-lg rounded-2xl border border-slate-200 bg-white/70 p-5 dark:border-slate-800 dark:bg-slate-900/60 sm:block">
              <div className="flex items-center gap-2">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
                  <GraduationCap size={19} />
                </div>

                <div>
                  <p className="text-sm font-bold">
                    EduNexus
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Campus Coordination & Academic Continuity
                  </p>
                </div>
              </div>

              <div className="mt-4 flex items-center gap-2 border-t border-slate-200 pt-4 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
                <CheckCircle2 size={15} className="text-emerald-500" />
                One workspace for a more coordinated campus.
              </div>
            </div>
          </div>

          {/* Login form */}
          <div className="mx-auto w-full max-w-[460px] lg:mx-0 lg:ml-auto">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xl shadow-slate-200/50 dark:border-slate-800 dark:bg-slate-900 dark:shadow-black/20 sm:p-9">
              <div className="mb-8">
                <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
                  <GraduationCap size={23} />
                </div>

                <p className="mb-2 text-xs font-bold uppercase tracking-[0.18em] text-indigo-600 dark:text-indigo-400">
                  Welcome back
                </p>

                <h2 className="text-3xl font-bold tracking-tight">
                  Sign in.
                </h2>

                <p className="mt-3 text-sm leading-6 text-slate-500 dark:text-slate-400">
                  Enter your credentials to continue to your workspace.
                </p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-5">
                {/* Email */}
                <div>
                  <label
                    htmlFor="email"
                    className="mb-2 block text-sm font-semibold text-slate-700 dark:text-slate-300"
                  >
                    Email address
                  </label>

                  <div className="relative">
                    <Mail
                      size={17}
                      className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                    />

                    <input
                      id="email"
                      type="email"
                      name="email"
                      autoComplete="email"
                      placeholder="you@example.com"
                      value={form.email}
                      onChange={handleChange}
                      required
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3.5 pl-11 pr-4 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-indigo-500 focus:bg-white focus:ring-4 focus:ring-indigo-500/10 dark:border-slate-700 dark:bg-slate-950 dark:text-white dark:hover:border-slate-600 dark:focus:border-indigo-400 dark:focus:bg-slate-950"
                    />
                  </div>
                </div>

                {/* Password */}
                <div>
                  <div className="mb-2 flex items-center justify-between gap-3">
                    <label
                      htmlFor="password"
                      className="block text-sm font-semibold text-slate-700 dark:text-slate-300"
                    >
                      Password
                    </label>

                    <span className="text-xs text-slate-400">
                      Keep it secure
                    </span>
                  </div>

                  <div className="relative">
                    <LockKeyhole
                      size={17}
                      className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                    />

                    <input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      name="password"
                      autoComplete="current-password"
                      placeholder="Enter your password"
                      value={form.password}
                      onChange={handleChange}
                      required
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3.5 pl-11 pr-12 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-indigo-500 focus:bg-white focus:ring-4 focus:ring-indigo-500/10 dark:border-slate-700 dark:bg-slate-950 dark:text-white dark:hover:border-slate-600 dark:focus:border-indigo-400 dark:focus:bg-slate-950"
                    />

                    <button
                      type="button"
                      onClick={() => setShowPassword((value) => !value)}
                      aria-label={showPassword ? "Hide password" : "Show password"}
                      className="absolute right-3 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-200/70 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                    >
                      {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="group flex w-full items-center justify-center gap-2.5 rounded-xl bg-indigo-600 px-5 py-3.5 text-sm font-semibold text-white shadow-sm shadow-indigo-600/20 transition hover:bg-indigo-700 focus:outline-none focus:ring-4 focus:ring-indigo-500/20 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {loading ? (
                    <>
                      <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                      Signing you in...
                    </>
                  ) : (
                    <>
                      Sign in to EduNexus
                      <ArrowRight
                        size={17}
                        className="transition-transform group-hover:translate-x-1"
                      />
                    </>
                  )}
                </button>
              </form>

              <div className="my-7 flex items-center gap-3">
                <div className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
                <span className="text-[10px] font-semibold tracking-wider text-slate-400">
                  NEW TO EDUNEXUS?
                </span>
                <div className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
              </div>

              <Link
                to="/signup"
                className="flex w-full items-center justify-center rounded-xl border border-slate-200 px-5 py-3.5 text-sm font-semibold text-slate-700 transition hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700 dark:border-slate-700 dark:text-slate-300 dark:hover:border-indigo-400/40 dark:hover:bg-indigo-400/5 dark:hover:text-indigo-300"
              >
                Create your account
              </Link>

              <p className="mt-6 text-center text-xs leading-5 text-slate-500 dark:text-slate-500">
                Keep your login credentials private and secure.
              </p>
            </div>

            <p className="mt-5 text-center text-xs text-slate-500 dark:text-slate-500">
              © 2026 EduNexus · Campus Coordination & Academic Continuity
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}

export default Login;