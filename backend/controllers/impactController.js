
const { pool: db } = require("../config/supabase");
const impactService = require("../services/impactService");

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
  (typeof value === "number" || typeof value === "string") &&
  /^\d+$/.test(String(value)) &&
  Number.isSafeInteger(Number(value)) &&
  Number(value) > 0;

const validDate = (value) => {
  if (
    typeof value !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(value)
  ) {
    return false;
  }

  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));

  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
};

const validTime = (value) =>
  typeof value === "string" &&
  /^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/.test(value);

const timeToSeconds = (value) => {
  const [hours, minutes, seconds = "0"] = String(value).split(":");

  return (
    Number(hours) * 3600 +
    Number(minutes) * 60 +
    Number(seconds)
  );
};

const validateRequest = (body = {}) => {
  const {
    scope,
    unavailable_faculty_id,
    unavailable_date,
    day_of_week,
    unavailable_start_time,
    unavailable_end_time,
    reason,
  } = body;

  if (!["one_time", "recurring"].includes(scope)) {
    return "Choose either one_time or recurring unavailability.";
  }

  if (!validId(unavailable_faculty_id)) {
    return "Choose a valid faculty member.";
  }

  if (
    scope === "one_time" &&
    !validDate(unavailable_date)
  ) {
    return "Provide a valid date in YYYY-MM-DD format.";
  }

  if (
    scope === "recurring" &&
    !DAYS.includes(day_of_week)
  ) {
    return "Choose a valid day of the week.";
  }

  const hasStart =
    unavailable_start_time !== undefined &&
    unavailable_start_time !== null &&
    unavailable_start_time !== "";

  const hasEnd =
    unavailable_end_time !== undefined &&
    unavailable_end_time !== null &&
    unavailable_end_time !== "";

  if (hasStart !== hasEnd) {
    return "Provide both unavailability start and end times, or leave both empty for a full-day absence.";
  }

  if (hasStart) {
    if (
      !validTime(unavailable_start_time) ||
      !validTime(unavailable_end_time)
    ) {
      return "Provide valid times in HH:MM or HH:MM:SS format.";
    }

    if (
      timeToSeconds(unavailable_start_time) >=
      timeToSeconds(unavailable_end_time)
    ) {
      return "End time must be after start time.";
    }
  }

  if (
    typeof reason !== "string" ||
    !reason.trim() ||
    reason.trim().length > 1000
  ) {
    return "Provide a reason of up to 1000 characters.";
  }

  return null;
};

const handleError = (res, error, fallbackMessage) => {
  console.error(fallbackMessage, error);

  return res.status(error.status || 500).json({
    success: false,
    message: error.status
      ? error.message
      : fallbackMessage,
  });
};

/* CREATE AND ANALYZE AN UNAVAILABILITY REQUEST */

exports.createRequest = async (req, res) => {
  try {
    const validationError = validateRequest(req.body);

    if (validationError) {
      return res.status(400).json({
        success: false,
        message: validationError,
      });
    }

    const result = await impactService.createRequest(
      {
        ...req.body,
        unavailable_faculty_id: Number(
          req.body.unavailable_faculty_id
        ),
        unavailable_start_time:
          req.body.unavailable_start_time || null,
        unavailable_end_time:
          req.body.unavailable_end_time || null,
        day_of_week:
          req.body.scope === "recurring"
            ? impactService.normalizeDay(req.body.day_of_week)
            : null,
      },
      req.user.id
    );

    return res.status(201).json({
      success: true,
      message: "Unavailability analyzed successfully.",
      data: result,
    });
  } catch (error) {
    return handleError(
      res,
      error,
      "Unable to analyze the unavailability request."
    );
  }
};

/* GET ALL REQUESTS */

exports.getRequests = async (req, res) => {
  try {
    const result = await db.query(
      `SELECT
         r.id,
         r.scope,
         r.unavailable_faculty_id,
         f.name AS faculty_name,
         r.unavailable_date,
         r.day_of_week,
         TO_CHAR(r.unavailable_start_time, 'HH24:MI') AS unavailable_start_time,
         TO_CHAR(r.unavailable_end_time, 'HH24:MI') AS unavailable_end_time,
         r.reason,
         r.status,
         r.created_at,
         COUNT(i.id)::integer AS affected_count,
         COUNT(i.id) FILTER (
           WHERE i.status = 'suggested'
         )::integer AS suggested_count,
         COUNT(i.id) FILTER (
           WHERE i.status = 'unresolved'
         )::integer AS unresolved_count,
         COUNT(i.id) FILTER (
           WHERE i.status = 'applied'
         )::integer AS applied_count
       FROM campus_change_requests r
       JOIN faculty f ON f.id = r.unavailable_faculty_id
       LEFT JOIN campus_change_impacts i ON i.request_id = r.id
       GROUP BY r.id, f.name
       ORDER BY r.created_at DESC
       LIMIT 100`
    );

    return res.json({
      success: true,
      count: result.rows.length,
      data: result.rows,
    });
  } catch (error) {
    return handleError(
      res,
      error,
      "Unable to retrieve campus impact requests."
    );
  }
};

/* GET ONE REQUEST WITH ITS IMPACT ANALYSIS */

exports.getRequestById = async (req, res) => {
  try {
    if (!validId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "A valid request ID is required.",
      });
    }

    const requestResult = await db.query(
      `SELECT
         r.*,
         f.name AS faculty_name,
         f.employee_code
       FROM campus_change_requests r
       JOIN faculty f ON f.id = r.unavailable_faculty_id
       WHERE r.id = $1`,
      [Number(req.params.id)]
    );

    if (requestResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Campus impact request not found.",
      });
    }

    const impactsResult = await db.query(
      `SELECT
         i.id,
         i.timetable_id,
         i.original_snapshot,
         i.suggestions,
         i.status,
         i.created_at,
         t.course_id,
         c.name AS course_name,
         t.subject_id,
         s.name AS subject_name
       FROM campus_change_impacts i
       LEFT JOIN timetables t ON t.id = i.timetable_id
       LEFT JOIN courses c ON c.id = t.course_id
       LEFT JOIN subjects s ON s.id = t.subject_id
       WHERE i.request_id = $1
       ORDER BY i.id`,
      [Number(req.params.id)]
    );

    return res.json({
      success: true,
      data: {
        request: requestResult.rows[0],
        impacts: impactsResult.rows,
      },
    });
  } catch (error) {
    return handleError(
      res,
      error,
      "Unable to retrieve the campus impact analysis."
    );
  }
};

/* APPROVE AND APPLY SELECTED SUGGESTIONS */

exports.approveRequest = async (req, res) => {
  try {
    if (!validId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "A valid request ID is required.",
      });
    }

    const selections = req.body?.selections;

    if (
      selections !== undefined &&
      (
        !selections ||
        typeof selections !== "object" ||
        Array.isArray(selections)
      )
    ) {
      return res.status(400).json({
        success: false,
        message: "Selections must be an object mapping impact IDs to suggestion indexes.",
      });
    }

    const result = await impactService.approveRequest(
      Number(req.params.id),
      selections || {},
      req.user.id
    );

    return res.json({
      success: true,
      message: "Campus impact request approved and timetable changes applied.",
      data: result,
    });
  } catch (error) {
    return handleError(
      res,
      error,
      "Unable to approve and apply this campus impact request."
    );
  }
};

/* REJECT A PENDING REQUEST */

exports.rejectRequest = async (req, res) => {
  try {
    if (!validId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "A valid request ID is required.",
      });
    }

    const result = await impactService.rejectRequest(
      Number(req.params.id)
    );

    return res.json({
      success: true,
      message: "Campus impact request rejected.",
      data: result,
    });
  } catch (error) {
    return handleError(
      res,
      error,
      "Unable to reject this campus impact request."
    );
  }
};