
const { pool: db } = require("../config/supabase");

const DAYS = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];

const validId = (value) =>
  Number.isSafeInteger(Number(value)) && Number(value) > 0;

const normalizeDay = (value) => {
  if (typeof value !== "string") return null;

  return (
    DAYS.find(
      (day) => day.toLowerCase() === value.trim().toLowerCase()
    ) || null
  );
};

const validTime = (value) =>
  typeof value === "string" &&
  /^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/.test(value);

const timeToSeconds = (value) => {
  const [hours, minutes, seconds = "0"] = value.split(":");

  return (
    Number(hours) * 3600 +
    Number(minutes) * 60 +
    Number(seconds)
  );
};

const handleError = (res, error, operation) => {
  console.error(`${operation} ERROR:`, error);

  if (error.code === "23505") {
    return res.status(409).json({
      success: false,
      message: "A record with these details already exists.",
    });
  }

  if (error.code === "23503") {
    return res.status(400).json({
      success: false,
      message: "A referenced record does not exist.",
    });
  }

  return res.status(500).json({
    success: false,
    message: "An unexpected database error occurred.",
  });
};

const timetableSelect = `
  SELECT
    t.id,
    t.course_id,
    c.name AS course_name,
    t.subject_id,
    s.name AS subject_name,
    t.teacher_id,
    f.name AS teacher_name,
    f.employee_code,
    t.classroom_id,
    cl.room_number,
    cl.building,
    t.day_of_week,
    TO_CHAR(t.start_time, 'HH24:MI') AS start_time,
    TO_CHAR(t.end_time, 'HH24:MI') AS end_time,
    t.created_at
  FROM timetables t
  JOIN courses c ON c.id = t.course_id
  JOIN subjects s ON s.id = t.subject_id
  JOIN faculty f ON f.id = t.teacher_id
  LEFT JOIN classrooms cl ON cl.id = t.classroom_id
`;

const dayOrderSql = `
  CASE t.day_of_week
    WHEN 'Monday' THEN 1
    WHEN 'Tuesday' THEN 2
    WHEN 'Wednesday' THEN 3
    WHEN 'Thursday' THEN 4
    WHEN 'Friday' THEN 5
    WHEN 'Saturday' THEN 6
    WHEN 'Sunday' THEN 7
    ELSE 8
  END
`;

/* GET TIMETABLE OPTIONS */

exports.getOptions = async (req, res) => {
  try {
    const [
      coursesResult,
      subjectsResult,
      facultyResult,
      classroomsResult,
    ] = await Promise.all([
      db.query(
        "SELECT id, name FROM courses ORDER BY name"
      ),
      db.query(
        "SELECT id, course_id, name FROM subjects ORDER BY name"
      ),
      db.query(
        `SELECT id, name, employee_code, department, designation
         FROM faculty
         WHERE status = 'active'
         ORDER BY name`
      ),
      db.query(
        `SELECT id, room_number, building, capacity
         FROM classrooms
         ORDER BY room_number`
      ),
    ]);

    return res.json({
      success: true,
      data: {
        courses: coursesResult.rows,
        subjects: subjectsResult.rows,
        faculty: facultyResult.rows,
        classrooms: classroomsResult.rows,
        days: DAYS,
      },
    });
  } catch (error) {
    return handleError(res, error, "GET TIMETABLE OPTIONS");
  }
};

/* GET ALL TIMETABLES */

exports.getTimetables = async (req, res) => {
  try {
    const result = await db.query(
      `${timetableSelect}
       ORDER BY ${dayOrderSql},
       t.start_time,
       c.name`
    );

    return res.json({
      success: true,
      count: result.rows.length,
      data: result.rows,
    });
  } catch (error) {
    return handleError(res, error, "GET TIMETABLES");
  }
};

/* VALIDATE TIMETABLE ENTRY */

async function validateEntry(body = {}, res, excludeId = null) {
  const courseId = Number(body.course_id);
  const subjectId = Number(body.subject_id);
  const teacherId = Number(body.teacher_id);

  const classroomId =
    body.classroom_id === "" ||
    body.classroom_id === null ||
    body.classroom_id === undefined
      ? null
      : Number(body.classroom_id);

  const day = normalizeDay(body.day_of_week);
  const start = body.start_time;
  const end = body.end_time;

  if (
    !validId(courseId) ||
    !validId(subjectId) ||
    !validId(teacherId)
  ) {
    res.status(400).json({
      success: false,
      message: "Choose a valid course, subject, and faculty member.",
    });

    return null;
  }

  if (classroomId !== null && !validId(classroomId)) {
    res.status(400).json({
      success: false,
      message: "Choose a valid classroom.",
    });

    return null;
  }

  if (
    !day ||
    !validTime(start) ||
    !validTime(end) ||
    timeToSeconds(start) >= timeToSeconds(end)
  ) {
    res.status(400).json({
      success: false,
      message:
        "Choose a valid day and time range. End time must be after start time.",
    });

    return null;
  }

  /* Validate course */

  const courseResult = await db.query(
    "SELECT id FROM courses WHERE id = $1",
    [courseId]
  );

  if (courseResult.rows.length === 0) {
    res.status(400).json({
      success: false,
      message: "Course not found.",
    });

    return null;
  }

  /* Validate subject belongs to course */

  const subjectResult = await db.query(
    `SELECT id
     FROM subjects
     WHERE id = $1 AND course_id = $2`,
    [subjectId, courseId]
  );

  if (subjectResult.rows.length === 0) {
    res.status(400).json({
      success: false,
      message: "The selected subject does not belong to this course.",
    });

    return null;
  }

  /* Validate active faculty */

  const facultyResult = await db.query(
    `SELECT id
     FROM faculty
     WHERE id = $1 AND status = 'active'`,
    [teacherId]
  );

  if (facultyResult.rows.length === 0) {
    res.status(400).json({
      success: false,
      message:
        "The selected faculty member is not active or does not exist.",
    });

    return null;
  }

  /* Validate classroom */

  if (classroomId !== null) {
    const classroomResult = await db.query(
      "SELECT id FROM classrooms WHERE id = $1",
      [classroomId]
    );

    if (classroomResult.rows.length === 0) {
      res.status(400).json({
        success: false,
        message: "Classroom not found.",
      });

      return null;
    }
  }

  /* Build reusable conflict query parameters */

  const exclusion = excludeId !== null
    ? " AND id <> $5"
    : "";

  /* Faculty conflict */

  const teacherParams = [
    day,
    end,
    start,
    teacherId,
  ];

  if (excludeId !== null) {
    teacherParams.push(excludeId);
  }

  const teacherConflicts = await db.query(
    `SELECT id
     FROM timetables
     WHERE day_of_week = $1
       AND start_time < $2
       AND end_time > $3
       AND teacher_id = $4
       ${exclusion}
     LIMIT 1`,
    teacherParams
  );

  if (teacherConflicts.rows.length > 0) {
    res.status(409).json({
      success: false,
      message:
        "This faculty member already has a class during that time.",
      conflict: "faculty",
    });

    return null;
  }

  /* Classroom conflict */

  if (classroomId !== null) {
    const roomParams = [
      day,
      end,
      start,
      classroomId,
    ];

    if (excludeId !== null) {
      roomParams.push(excludeId);
    }

    const roomConflicts = await db.query(
      `SELECT id
       FROM timetables
       WHERE day_of_week = $1
         AND start_time < $2
         AND end_time > $3
         AND classroom_id = $4
         ${exclusion}
       LIMIT 1`,
      roomParams
    );

    if (roomConflicts.rows.length > 0) {
      res.status(409).json({
        success: false,
        message:
          "This classroom is already booked during that time.",
        conflict: "classroom",
      });

      return null;
    }
  }

  /* Course conflict */

  const courseParams = [
    day,
    end,
    start,
    courseId,
  ];

  if (excludeId !== null) {
    courseParams.push(excludeId);
  }

  const courseConflicts = await db.query(
    `SELECT id
     FROM timetables
     WHERE day_of_week = $1
       AND start_time < $2
       AND end_time > $3
       AND course_id = $4
       ${exclusion}
     LIMIT 1`,
    courseParams
  );

  if (courseConflicts.rows.length > 0) {
    res.status(409).json({
      success: false,
      message:
        "This course already has a scheduled class during that time.",
      conflict: "course",
    });

    return null;
  }

  return {
    courseId,
    subjectId,
    teacherId,
    classroomId,
    day,
    start,
    end,
  };
}

/* ADD TIMETABLE */

exports.addTimetable = async (req, res) => {
  try {
    const entry = await validateEntry(req.body, res);

    if (!entry) return;

    const result = await db.query(
      `INSERT INTO timetables
        (course_id, subject_id, teacher_id, classroom_id,
         day_of_week, start_time, end_time)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING id`,
      [
        entry.courseId,
        entry.subjectId,
        entry.teacherId,
        entry.classroomId,
        entry.day,
        entry.start,
        entry.end,
      ]
    );

    const timetableResult = await db.query(
      `${timetableSelect}
       WHERE t.id = $1`,
      [result.rows[0].id]
    );

    return res.status(201).json({
      success: true,
      message: "Timetable entry created successfully.",
      data: timetableResult.rows[0],
    });
  } catch (error) {
    return handleError(res, error, "ADD TIMETABLE");
  }
};

/* UPDATE TIMETABLE */

exports.updateTimetable = async (req, res) => {
  try {
    const id = Number(req.params.id);

    if (!validId(id)) {
      return res.status(400).json({
        success: false,
        message: "A valid timetable ID is required.",
      });
    }

    const existing = await db.query(
      "SELECT id FROM timetables WHERE id = $1",
      [id]
    );

    if (existing.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Timetable entry not found.",
      });
    }

    const entry = await validateEntry(req.body, res, id);

    if (!entry) return;

    await db.query(
      `UPDATE timetables
       SET course_id = $1,
           subject_id = $2,
           teacher_id = $3,
           classroom_id = $4,
           day_of_week = $5,
           start_time = $6,
           end_time = $7
       WHERE id = $8`,
      [
        entry.courseId,
        entry.subjectId,
        entry.teacherId,
        entry.classroomId,
        entry.day,
        entry.start,
        entry.end,
        id,
      ]
    );

    const timetableResult = await db.query(
      `${timetableSelect}
       WHERE t.id = $1`,
      [id]
    );

    return res.json({
      success: true,
      message: "Timetable entry updated successfully.",
      data: timetableResult.rows[0],
    });
  } catch (error) {
    return handleError(res, error, "UPDATE TIMETABLE");
  }
};

/* DELETE TIMETABLE */

exports.deleteTimetable = async (req, res) => {
  try {
    const id = Number(req.params.id);

    if (!validId(id)) {
      return res.status(400).json({
        success: false,
        message: "A valid timetable ID is required.",
      });
    }

    const result = await db.query(
      "DELETE FROM timetables WHERE id = $1 RETURNING id",
      [id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({
        success: false,
        message: "Timetable entry not found.",
      });
    }

    return res.json({
      success: true,
      message: "Timetable entry deleted successfully.",
    });
  } catch (error) {
    return handleError(res, error, "DELETE TIMETABLE");
  }
};

/* ADD SUBJECT */

exports.addSubject = async (req, res) => {
  try {
    const courseId = Number(req.body?.course_id);

    const name =
      typeof req.body?.name === "string"
        ? req.body.name.trim()
        : "";

    if (!validId(courseId) || !name || name.length > 255) {
      return res.status(400).json({
        success: false,
        message:
          "Choose a valid course and provide a subject name (max 255 characters).",
      });
    }

    const courses = await db.query(
      "SELECT id FROM courses WHERE id = $1",
      [courseId]
    );

    if (courses.rows.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Course not found.",
      });
    }

    const result = await db.query(
      `INSERT INTO subjects (course_id, name)
       VALUES ($1, $2)
       RETURNING id`,
      [courseId, name]
    );

    return res.status(201).json({
      success: true,
      message: "Subject added successfully.",
      data: {
        id: result.rows[0].id,
        course_id: courseId,
        name,
      },
    });
  } catch (error) {
    return handleError(res, error, "ADD SUBJECT");
  }
};

/* ADD CLASSROOM */

exports.addClassroom = async (req, res) => {
  try {
    const roomNumber =
      typeof req.body?.room_number === "string"
        ? req.body.room_number.trim()
        : "";

    const building =
      typeof req.body?.building === "string"
        ? req.body.building.trim()
        : null;

    const capacity = Number(req.body?.capacity);

    if (
      !roomNumber ||
      roomNumber.length > 50 ||
      !Number.isSafeInteger(capacity) ||
      capacity <= 0
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Provide a room number (max 50 characters) and a positive whole-number capacity.",
      });
    }

    if (building && building.length > 100) {
      return res.status(400).json({
        success: false,
        message: "Building name must not exceed 100 characters.",
      });
    }

    const existing = await db.query(
      "SELECT id FROM classrooms WHERE room_number = $1",
      [roomNumber]
    );

    if (existing.rows.length > 0) {
      return res.status(409).json({
        success: false,
        message:
          "A classroom with this room number already exists.",
      });
    }

    const result = await db.query(
      `INSERT INTO classrooms (room_number, building, capacity)
       VALUES ($1, $2, $3)
       RETURNING id`,
      [roomNumber, building || null, capacity]
    );

    return res.status(201).json({
      success: true,
      message: "Classroom added successfully.",
      data: {
        id: result.rows[0].id,
        room_number: roomNumber,
        building,
        capacity,
      },
    });
  } catch (error) {
    return handleError(res, error, "ADD CLASSROOM");
  }
};