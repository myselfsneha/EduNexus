
import { useMemo } from "react";
import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  ResponsiveContainer,
  Legend,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
} from "recharts";
import {
  Users,
  GraduationCap,
  ChartPie,
  ChartColumn,
  BookOpen,
  TrendingUp,
} from "lucide-react";
import { useTheme } from "../context/ThemeContext";

const CHART_COLORS = [
  "#4F46E5",
  "#0F9F91",
  "#38A3D1",
  "#8B7CE8",
  "#D69A38",
  "#D76B91",
  "#399B83",
  "#D98252",
  "#7186C7",
];

const CHART_INITIAL_DIMENSION = {
  width: 600,
  height: 320,
};

const YEAR_GROUPS = [
  {
    label: "1st Year",
    color: "#4F46E5",
    soft: "bg-indigo-500/10",
    text: "text-indigo-500",
    aliases: ["1", "1st", "first", "first year", "1st year", "year 1"],
  },
  {
    label: "2nd Year",
    color: "#0F9F91",
    soft: "bg-teal-500/10",
    text: "text-teal-600 dark:text-teal-400",
    aliases: ["2", "2nd", "second", "second year", "2nd year", "year 2"],
  },
  {
    label: "3rd Year",
    color: "#D69A38",
    soft: "bg-amber-500/10",
    text: "text-amber-600 dark:text-amber-400",
    aliases: ["3", "3rd", "third", "third year", "3rd year", "year 3"],
  },
  {
    label: "4th Year",
    color: "#D76B91",
    soft: "bg-rose-500/10",
    text: "text-rose-600 dark:text-rose-400",
    aliases: ["4", "4th", "fourth", "fourth year", "4th year", "year 4"],
  },
];

function normalizeYear(value) {
  return String(value ?? "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
}

function getYearGroup(value) {
  const normalized = normalizeYear(value);

  return YEAR_GROUPS.find((group) =>
    group.aliases.includes(normalized)
  );
}

function StudentChart({ students = [] }) {
  const { darkMode } = useTheme();

  const theme = {
    panel: "border-[var(--border)] bg-[var(--surface)] shadow-[var(--shadow-sm)]",
    heading: "text-[var(--text)]",
    muted: "text-[var(--text-muted)]",
    subtle: "text-[var(--text-secondary)]",
    grid: darkMode ? "#334155" : "#E8ECF2",
    axis: darkMode ? "#94A3B8" : "#64748B",
    tooltipBg: darkMode ? "#111827" : "#FFFFFF",
    tooltipBorder: darkMode ? "#334155" : "#E2E8F0",
    tooltipText: darkMode ? "#F8FAFC" : "#0F172A",
    soft: "bg-[var(--surface-muted)]",
    divider: "border-[var(--border)]",
    track: "bg-[var(--surface-muted)]",
  };

  const { pieData, barData, yearTotals, unknownYearCount } =
    useMemo(() => {
      const courseCount = {};
      const yearCount = {};

      students.forEach((student) => {
        const course = String(student.course || "Unknown").trim() || "Unknown";
        const year = String(student.year || "Unknown").trim() || "Unknown";

        courseCount[course] = (courseCount[course] || 0) + 1;
        yearCount[year] = (yearCount[year] || 0) + 1;
      });

      const courses = Object.entries(courseCount)
        .map(([name, value]) => ({ name, value }))
        .sort((a, b) => b.value - a.value);

      const years = Object.entries(yearCount)
        .map(([year, count]) => ({
          year,
          students: count,
        }))
        .sort((a, b) => {
          const aGroup = getYearGroup(a.year);
          const bGroup = getYearGroup(b.year);

          if (aGroup && bGroup) {
            return (
              YEAR_GROUPS.indexOf(aGroup) -
              YEAR_GROUPS.indexOf(bGroup)
            );
          }

          if (aGroup) return -1;
          if (bGroup) return 1;

          return a.year.localeCompare(b.year);
        });

      const totals = YEAR_GROUPS.map((group) => {
        const value = Object.entries(yearCount).reduce(
          (total, [year, count]) =>
            getYearGroup(year) === group ? total + count : total,
          0
        );

        return {
          ...group,
          value,
        };
      });

      const unknown = Object.entries(yearCount).reduce(
        (total, [year, count]) =>
          getYearGroup(year) ? total : total + count,
        0
      );

      return {
        pieData: courses,
        barData: years,
        yearTotals: totals,
        unknownYearCount: unknown,
      };
    }, [students]);

  const totalStudents = students.length;
  const courseCount = pieData.length;
  const yearCount = barData.length;

  const chartTooltipStyle = {
    backgroundColor: theme.tooltipBg,
    border: `1px solid ${theme.tooltipBorder}`,
    borderRadius: "12px",
    color: theme.tooltipText,
    boxShadow: "0 8px 24px rgba(15, 23, 42, 0.10)",
    padding: "10px 12px",
    fontSize: "12px",
  };

  const chartHeading = (icon, eyebrow, title, description) => (
    <div className="mb-5 flex items-start gap-3">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-500">
        {icon}
      </div>

      <div className="min-w-0">
        <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-indigo-500">
          {eyebrow}
        </p>

        <h2 className={`mt-1 text-base font-semibold ${theme.heading}`}>
          {title}
        </h2>

        <p className={`mt-1 text-xs leading-5 ${theme.muted}`}>
          {description}
        </p>
      </div>
    </div>
  );

  if (totalStudents === 0) {
    return (
      <section className="min-w-0 space-y-5">
        <div>
          <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-indigo-500">
            <ChartColumn size={15} />
            Institutional overview
          </div>

          <h2 className={`text-xl font-semibold tracking-tight ${theme.heading}`}>
            Student analytics
          </h2>

          <p className={`mt-1 text-sm ${theme.muted}`}>
            Enrollment insights across courses and academic years.
          </p>
        </div>

        <div
          className={`rounded-2xl border px-5 py-12 text-center sm:py-16 ${theme.panel}`}
        >
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-500/10 text-indigo-500">
            <ChartPie size={26} />
          </div>

          <h3 className={`text-base font-semibold ${theme.heading}`}>
            No student data available
          </h3>

          <p className={`mx-auto mt-2 max-w-md text-sm leading-6 ${theme.muted}`}>
            Course distribution and academic-year statistics will appear here
            once student records have been added.
          </p>

          <span className="mt-5 inline-flex items-center gap-2 rounded-lg bg-indigo-500/10 px-3 py-2 text-xs font-semibold text-indigo-500">
            <GraduationCap size={15} />
            Waiting for student records
          </span>
        </div>
      </section>
    );
  }

  return (
    <section className="min-w-0 space-y-5">
      {/* Section heading */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-indigo-500">
            <ChartColumn size={15} />
            Institutional overview
          </div>

          <h2 className={`text-xl font-semibold tracking-tight ${theme.heading}`}>
            Student analytics
          </h2>

          <p className={`mt-1 text-sm ${theme.muted}`}>
            Enrollment distribution across courses and academic years.
          </p>
        </div>

        <div className={`inline-flex w-fit items-center gap-3 rounded-xl border px-4 py-2.5 ${theme.panel}`}>
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-500/10 text-indigo-500">
            <Users size={18} />
          </span>

          <div>
            <p className={`text-lg font-semibold leading-tight tabular-nums ${theme.heading}`}>
              {totalStudents}
            </p>
            <p className={`text-[11px] ${theme.muted}`}>
              Total students
            </p>
          </div>
        </div>
      </div>

      {/* Academic year summary */}
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {yearTotals.map((year) => {
          const percentage = Math.round(
            (year.value / totalStudents) * 100
          );

          return (
            <article
              key={year.label}
              className={`rounded-2xl border p-4 transition-colors ${theme.panel}`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className={`text-xs font-medium ${theme.muted}`}>
                  {year.label}
                </span>

                <span className={`flex h-8 w-8 items-center justify-center rounded-lg ${year.soft} ${year.text}`}>
                  <GraduationCap size={17} />
                </span>
              </div>

              <p className={`mt-3 text-2xl font-semibold tabular-nums ${theme.heading}`}>
                {year.value}
              </p>

              <div className="mt-3 flex items-center justify-between gap-2">
                <span className={`text-[11px] ${theme.muted}`}>
                  Share of enrollment
                </span>

                <span className={`text-xs font-semibold ${year.text}`}>
                  {percentage}%
                </span>
              </div>

              <div className={`mt-2 h-1.5 overflow-hidden rounded-full ${theme.track}`}>
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{
                    width: `${percentage}%`,
                    backgroundColor: year.color,
                  }}
                />
              </div>
            </article>
          );
        })}
      </div>

      {unknownYearCount > 0 && (
        <div className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-3 ${theme.panel}`}>
          <div className="flex items-center gap-2">
            <GraduationCap size={16} className="text-amber-500" />
            <span className={`text-xs ${theme.muted}`}>
              Students with unrecognized or missing year information
            </span>
          </div>

          <span className={`text-sm font-semibold tabular-nums ${theme.heading}`}>
            {unknownYearCount}
          </span>
        </div>
      )}

      {/* Charts */}
      <div className="grid min-w-0 grid-cols-1 gap-5 xl:grid-cols-2">
        {/* Course distribution */}
        <article className={`min-w-0 rounded-2xl border p-4 sm:p-5 ${theme.panel}`}>
          {chartHeading(
            <ChartPie size={19} />,
            "Course breakdown",
            "Students by course",
            "Enrollment distribution across registered courses."
          )}

          <div className="mb-3 flex flex-wrap gap-2">
            <span className={`rounded-lg px-2.5 py-1.5 text-xs ${theme.soft} ${theme.muted}`}>
              {courseCount} {courseCount === 1 ? "course" : "courses"}
            </span>

            <span className="rounded-lg bg-indigo-500/10 px-2.5 py-1.5 text-xs font-semibold text-indigo-500">
              {totalStudents} students
            </span>
          </div>

          {pieData.length === 0 ? (
            <div className={`flex h-72 items-center justify-center text-sm ${theme.muted}`}>
              No course data available.
            </div>
          ) : (
            <div className="h-[300px] min-h-[300px] w-full min-w-0">
              <ResponsiveContainer
                width="100%"
                height="100%"
                minWidth={1}
                minHeight={300}
                initialDimension={CHART_INITIAL_DIMENSION}
              >
                <PieChart>
                  <Pie
                    data={pieData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="45%"
                    innerRadius="48%"
                    outerRadius="72%"
                    paddingAngle={3}
                    cornerRadius={4}
                    stroke="none"
                  >
                    {pieData.map((entry, index) => (
                      <Cell
                        key={`${entry.name}-${index}`}
                        fill={CHART_COLORS[index % CHART_COLORS.length]}
                      />
                    ))}
                  </Pie>

                  <Tooltip
                    contentStyle={chartTooltipStyle}
                    itemStyle={{ color: theme.tooltipText }}
                    formatter={(value, name) => [
                      `${value} ${Number(value) === 1 ? "student" : "students"}`,
                      name,
                    ]}
                  />

                  <Legend
                    verticalAlign="bottom"
                    align="center"
                    iconType="circle"
                    iconSize={8}
                    wrapperStyle={{
                      fontSize: "11px",
                      color: theme.axis,
                      paddingTop: "10px",
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}

          {/* Top course breakdown */}
          <div className={`mt-3 space-y-3 border-t pt-4 ${theme.divider}`}>
            <p className={`text-xs font-semibold ${theme.heading}`}>
              Course enrollment
            </p>

            {pieData.slice(0, 5).map((course, index) => {
              const percentage = Math.round(
                (course.value / totalStudents) * 100
              );

              return (
                <div key={course.name}>
                  <div className="mb-1.5 flex items-center justify-between gap-3 text-xs">
                    <span className={`flex min-w-0 items-center gap-2 font-medium ${theme.subtle}`}>
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{
                          backgroundColor:
                            CHART_COLORS[index % CHART_COLORS.length],
                        }}
                      />

                      <span className="truncate">{course.name}</span>
                    </span>

                    <span className={`shrink-0 tabular-nums ${theme.muted}`}>
                      {course.value} · {percentage}%
                    </span>
                  </div>

                  <div className={`h-1.5 overflow-hidden rounded-full ${theme.track}`}>
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${percentage}%`,
                        backgroundColor:
                          CHART_COLORS[index % CHART_COLORS.length],
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </article>

        {/* Year distribution */}
        <article className={`min-w-0 rounded-2xl border p-4 sm:p-5 ${theme.panel}`}>
          {chartHeading(
            <ChartColumn size={19} />,
            "Academic breakdown",
            "Students by year",
            "Compare enrollment across recorded academic years."
          )}

          <div className="mb-3 flex flex-wrap gap-2">
            <span className={`rounded-lg px-2.5 py-1.5 text-xs ${theme.soft} ${theme.muted}`}>
              {yearCount} {yearCount === 1 ? "year group" : "year groups"}
            </span>

            <span className="rounded-lg bg-teal-500/10 px-2.5 py-1.5 text-xs font-semibold text-teal-600 dark:text-teal-400">
              {totalStudents} students
            </span>
          </div>

          {barData.length === 0 ? (
            <div className={`flex h-72 items-center justify-center text-sm ${theme.muted}`}>
              No academic-year data available.
            </div>
          ) : (
            <div className="h-[300px] min-h-[300px] w-full min-w-0">
              <ResponsiveContainer
                width="100%"
                height="100%"
                minWidth={1}
                minHeight={300}
                initialDimension={CHART_INITIAL_DIMENSION}
              >
                <BarChart
                  data={barData}
                  margin={{ top: 12, right: 8, left: -18, bottom: 8 }}
                  barCategoryGap="28%"
                >
                  <defs>
                    <linearGradient
                      id="studentBarGradient"
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="1"
                    >
                      <stop offset="0%" stopColor="#4F46E5" />
                      <stop offset="100%" stopColor="#0F9F91" />
                    </linearGradient>
                  </defs>

                  <CartesianGrid
                    stroke={theme.grid}
                    strokeDasharray="4 5"
                    vertical={false}
                  />

                  <XAxis
                    dataKey="year"
                    tick={{ fill: theme.axis, fontSize: 11 }}
                    axisLine={{ stroke: theme.grid }}
                    tickLine={false}
                    tickMargin={10}
                    interval={0}
                  />

                  <YAxis
                    allowDecimals={false}
                    tick={{ fill: theme.axis, fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    tickMargin={8}
                  />

                  <Tooltip
                    contentStyle={chartTooltipStyle}
                    cursor={{
                      fill: darkMode
                        ? "rgba(79,70,229,0.10)"
                        : "rgba(79,70,229,0.06)",
                    }}
                    formatter={(value) => [
                      `${value} ${Number(value) === 1 ? "student" : "students"}`,
                      "Enrollment",
                    ]}
                    labelStyle={{
                      color: theme.tooltipText,
                      fontWeight: 700,
                      marginBottom: 4,
                    }}
                  />

                  <Bar
                    dataKey="students"
                    name="Students"
                    fill="url(#studentBarGradient)"
                    radius={[7, 7, 0, 0]}
                    maxBarSize={54}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}

          <div className={`mt-3 flex items-start gap-3 rounded-xl p-3.5 ${theme.soft}`}>
            <BookOpen size={16} className="mt-0.5 shrink-0 text-teal-500" />

            <p className={`text-xs leading-5 ${theme.muted}`}>
              Year groups use the values stored in student records. Unknown
              and missing year values are retained in the chart.
            </p>
          </div>
        </article>
      </div>

      {/* Analytics footer */}
      <div className={`flex flex-col gap-3 rounded-2xl border p-4 sm:flex-row sm:items-center sm:justify-between ${theme.panel}`}>
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-500/10 text-indigo-500">
            <TrendingUp size={18} />
          </div>

          <div>
            <p className={`text-sm font-semibold ${theme.heading}`}>
              Enrollment overview
            </p>

            <p className={`mt-0.5 text-xs ${theme.muted}`}>
              Calculated from the current student records.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <span className="rounded-lg bg-indigo-500/10 px-3 py-2 text-xs font-semibold text-indigo-500">
            {courseCount} courses
          </span>

          <span className="rounded-lg bg-teal-500/10 px-3 py-2 text-xs font-semibold text-teal-600 dark:text-teal-400">
            {yearCount} year groups
          </span>
        </div>
      </div>
    </section>
  );
}

export default StudentChart;