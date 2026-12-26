
const { pool: db } = require("../config/supabase");

const isValidStudentId = (id) =>
  Number.isInteger(Number(id)) && Number(id) > 0;

const isValidDate = (date) => {
  if (
    typeof date !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(date)
  ) {
    return false;
  }

  const parsed = new Date(`${date}T00:00:00.000Z`);

  return (
    !Number.isNaN(parsed.getTime()) &&
    parsed.toISOString().slice(0, 10) === date
  );
};

const VALID_STATUSES = ["present", "absent"];

/* MARK ATTENDANCE — ADMIN ONLY */

exports.markAttendance = async (req, res) => {
  try {
    const { student_id, date, status } = req.body || {};

    if (!isValidStudentId(student_id)) {
      return res.status(400).json({
        success: false,
        message: "A valid student ID is required.",
      });
    }

    if (!isValidDate(date)) {
      return res.status(400).json({
        success: false,
        message: "Date must be a valid date in YYYY-MM-DD format.",
      });
    }

    if (
      typeof status !== "string" ||
      !VALID_STATUSES.includes(status.toLowerCase())
    ) {
      return res.status(400).json({
        success: false,
        message: "Status must be present or absent.",
      });
    }

    const normalizedStatus =
      status.toLowerCase() === "present" ? "Present" : "Absent";

    const students = await db.query(
      `SELECT id
       FROM public.students
       WHERE id = $1
       LIMIT 1`,
      [student_id]
    );

    if (students.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Student not found.",
      });
    }

    const existing = await db.query(
      `SELECT id
       FROM public.attendance
       WHERE student_id = $1 AND date = $2
       LIMIT 1`,
      [student_id, date]
    );

    if (existing.rows.length > 0) {
      return res.status(409).json({
        success: false,
        message:
          "Attendance has already been recorded for this student and date.",
      });
    }

    await db.query(
      `INSERT INTO public.attendance (student_id, date, status)
       VALUES ($1, $2, $3)`,
      [student_id, date, normalizedStatus]
    );

    return res.status(201).json({
      success: true,
      message: "Attendance marked successfully.",
    });
  } catch (error) {
    console.error("MARK ATTENDANCE ERROR:", error);

    if (error.code === "23505") {
      return res.status(409).json({
        success: false,
        message:
          "Attendance already exists for this student and date.",
      });
    }

    if (error.code === "23503") {
      return res.status(404).json({
        success: false,
        message: "Student record no longer exists.",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Unable to mark attendance.",
    });
  }
};

/* GET ATTENDANCE — ADMIN ONLY */

exports.getAttendance = async (req, res) => {
  try {
    const { student_id, date, status } = req.query;

    let sql = `
      SELECT *
      FROM public.attendance
      WHERE 1 = 1
    `;

    const params = [];

    if (student_id !== undefined) {
      if (!isValidStudentId(student_id)) {
        return res.status(400).json({
          success: false,
          message: "Invalid student ID.",
        });
      }

      params.push(student_id);
      sql += ` AND student_id = $${params.length}`;
    }

    if (date !== undefined) {
      if (!isValidDate(date)) {
        return res.status(400).json({
          success: false,
          message: "Date must be in YYYY-MM-DD format.",
        });
      }

      params.push(date);
      sql += ` AND date = $${params.length}`;
    }

    if (status !== undefined) {
      if (
        typeof status !== "string" ||
        !VALID_STATUSES.includes(status.toLowerCase())
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid attendance status.",
        });
      }

      const normalizedStatus =
        status.toLowerCase() === "present" ? "Present" : "Absent";

      params.push(normalizedStatus);
      sql += ` AND status = $${params.length}`;
    }

    sql += " ORDER BY date DESC";

    const result = await db.query(sql, params);

    return res.status(200).json({
      success: true,
      count: result.rows.length,
      data: result.rows,
    });
  } catch (error) {
    console.error("GET ATTENDANCE ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve attendance records.",
    });
  }
};

/* GET MY ATTENDANCE — AUTHENTICATED STUDENT ONLY */

exports.getMyAttendance = async (req, res) => {
  try {
    // Only student accounts can access this endpoint.
    if (req.user?.role !== "student") {
      return res.status(403).json({
        success: false,
        message: "Only student accounts can access this resource.",
      });
    }

    const userId = Number(req.user.id);

    if (!Number.isSafeInteger(userId) || userId <= 0) {
      return res.status(401).json({
        success: false,
        message: "Invalid authenticated account.",
      });
    }

    // Resolve the academic student record from the authenticated account.
    // Never accept student_id from the client.
    const studentResult = await db.query(
      `SELECT id, name, course, year
       FROM public.students
       WHERE user_id = $1
       LIMIT 1`,
      [userId]
    );

    if (studentResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message:
          "Your account is not linked to an academic student record. Please contact the administrator.",
        code: "STUDENT_PROFILE_NOT_LINKED",
      });
    }

    const student = studentResult.rows[0];

    // Fetch attendance exclusively for the resolved student record.
    const attendanceResult = await db.query(
      `SELECT id, student_id, date, status, created_at
       FROM public.attendance
       WHERE student_id = $1
       ORDER BY date DESC, id DESC`,
      [student.id]
    );

    const summaryResult = await db.query(
      `SELECT
         COUNT(*)::integer AS total,
         COUNT(*) FILTER (WHERE status = 'Present')::integer AS present,
         COUNT(*) FILTER (WHERE status = 'Absent')::integer AS absent
       FROM public.attendance
       WHERE student_id = $1`,
      [student.id]
    );

    const summary = summaryResult.rows[0];
    const total = summary.total;
    const present = summary.present;

    const percentage =
      total > 0
        ? Number(((present / total) * 100).toFixed(2))
        : null;

    return res.status(200).json({
      success: true,
      student: {
        id: student.id,
        name: student.name,
        course: student.course,
        year: student.year,
      },
      summary: {
        total,
        present,
        absent: summary.absent,
        percentage,
      },
      count: attendanceResult.rows.length,
      data: attendanceResult.rows,
    });
  } catch (error) {
    console.error("GET MY ATTENDANCE ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve your attendance records.",
    });
  }
};