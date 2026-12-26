
import { Moon, Sun } from "lucide-react";
import { useTheme } from "../context/ThemeContext";

function ThemeToggle() {
  const { darkMode, toggleTheme } = useTheme();

  const label = darkMode ? "Switch to light mode" : "Switch to dark mode";

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={label}
      aria-pressed={Boolean(darkMode)}
      title={label}
      className={`
        group inline-flex items-center justify-center gap-2.5
        rounded-xl border px-3 py-2.5
        text-sm font-medium
        transition-colors duration-200
        focus-visible:outline-none
        focus-visible:ring-2 focus-visible:ring-indigo-500
        focus-visible:ring-offset-2
        ${
          darkMode
            ? "border-slate-700 bg-slate-800/80 text-slate-200 hover:border-slate-600 hover:bg-slate-700"
            : "border-slate-200 bg-white text-slate-700 hover:border-indigo-200 hover:bg-slate-50 hover:text-indigo-700"
        }
      `}
    >
      <span
        className={`
          flex h-8 w-8 items-center justify-center rounded-lg
          transition-colors duration-200
          ${
            darkMode
              ? "bg-amber-400/10 text-amber-300"
              : "bg-indigo-50 text-indigo-600"
          }
        `}
      >
        {darkMode ? (
          <Sun
            size={17}
            strokeWidth={2}
            className="transition-transform duration-300 group-hover:rotate-45"
          />
        ) : (
          <Moon
            size={17}
            strokeWidth={2}
            className="transition-transform duration-300 group-hover:-rotate-12"
          />
        )}
      </span>

      <span className="hidden sm:inline">
        {darkMode ? "Light mode" : "Dark mode"}
      </span>
    </button>
  );
}

export default ThemeToggle;