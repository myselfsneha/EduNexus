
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

const normalizeDay = (value) => {
  if (typeof value !== "string") return null;

  return (
    DAYS.find((day) => day.toLowerCase() === value.trim().toLowerCase()) ||
    null
  );
};

const timeToSeconds = (value) => {
  const [hours, minutes, seconds = "0"] = String(value).split(":");

  return Number(hours) * 3600 + Number(minutes) * 60 + Number(seconds);
};

const secondsToTime = (seconds) => {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const remainingSeconds = seconds % 60;

  return [
    String(hours).padStart(2, "0"),
    String(minutes).padStart(2, "0"),
    String(remainingSeconds).padStart(2, "0"),
  ].join(":");
};

const throwError = (message, status = 400) => {
  const error = new Error(message);
  error.status = status;
  throw error;
};

/*
 * Converts a date into its weekday.
 *
 * PostgreSQL DATE values may arrive as JavaScript Date objects.
 * Use local date components for Date objects because node-postgres
 * parses DATE values using the local timezone.
 */
const getDayFromDate = (date) => {
  let year;
  let month;
  let day;

  if (date instanceof Date) {
    if (Number.isNaN(date.getTime())) {
      throwError("Invalid unavailability date.");
    }

    year = date.getFullYear();
    month = date.getMonth() + 1;
    day = date.getDate();
  } else if (typeof date === "string") {
    const match = date.trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);

    if (!match) {
      throwError("Invalid unavailability date. Expected YYYY-MM-DD.");
    }

    year = Number(match[1]);
    month = Number(match[2]);
    day = Number(match[3]);

    const check = new Date(Date.UTC(year, month - 1, day));

    if (
      check.getUTCFullYear() !== year ||
      check.getUTCMonth() + 1 !== month ||
      check.getUTCDate() !== day
    ) {
      throwError("Invalid calendar date.");
    }
  } else {
    throwError("Invalid unavailability date.");
  }

  const weekday = new Date(
    Date.UTC(year, month - 1, day)
  ).getUTCDay();

  return DAYS[weekday === 0 ? 6 : weekday - 1];
};

const getAffectedClasses = async (client, request) => {
  const day =
    request.scope === "one_time"
      ? getDayFromDate(request.unavailable_date)
      : normalizeDay(request.day_of_week);

  if (!day) {
    throwError("A valid weekday is required for impact analysis.");
  }

  const params = [
    request.unavailable_faculty_id,
    day,
  ];

  let timeCondition = "";

  if (
    request.unavailable_start_time &&
    request.unavailable_end_time
  ) {
    params.push(
      request.unavailable_end_time,
      request.unavailable_start_time
    );

    timeCondition = `
      AND t.start_time < $3::time
      AND t.end_time > $4::time
    `;
  }

  const oneTimeCondition =
    request.scope === "one_time"
      ? `
        AND NOT EXISTS (
          SELECT 1
          FROM timetable_overrides existing_override
          WHERE existing_override.timetable_id = t.id
            AND existing_override.occurrence_date = $${params.length + 1}::date
            AND existing_override.status = 'applied'
        )
      `
      : "";

  if (request.scope === "one_time") {
    params.push(request.unavailable_date);
  }

  const result = await client.query(
    `SELECT
       t.id,
       t.course_id,
       c.name AS course_name,
       t.subject_id,
       s.name AS subject_name,
       t.teacher_id,
       f.name AS teacher_name,
       t.classroom_id,
       cl.room_number,
       cl.building,
       t.day_of_week,
       TO_CHAR(t.start_time, 'HH24:MI:SS') AS start_time,
       TO_CHAR(t.end_time, 'HH24:MI:SS') AS end_time
     FROM timetables t
     JOIN courses c ON c.id = t.course_id
     JOIN subjects s ON s.id = t.subject_id
     JOIN faculty f ON f.id = t.teacher_id
     LEFT JOIN classrooms cl ON cl.id = t.classroom_id
     WHERE t.teacher_id = $1
       AND t.day_of_week = $2
       ${timeCondition}
       ${oneTimeCondition}
     ORDER BY t.start_time`,
    params
  );

  return result.rows;
};

const facultyCandidates = async (client, unavailableFacultyId) => {
  const result = await client.query(
    `SELECT
       id,
       name,
       employee_code,
       department,
       designation
     FROM faculty
     WHERE status = 'active'
       AND id <> $1
     ORDER BY name`,
    [unavailableFacultyId]
  );

  return result.rows;
};

const classroomCandidates = async (client) => {
  const result = await client.query(
    `SELECT id, room_number, building, capacity
     FROM classrooms
     ORDER BY building NULLS LAST, room_number`
  );

  return result.rows;
};

const hasScheduleConflict = async (
  client,
  request,
  timetable,
  candidate
) => {
  const isOneTime = request.scope === "one_time";

  const overrideJoin = isOneTime
    ? `LEFT JOIN timetable_overrides o
         ON o.timetable_id = t.id
        AND o.occurrence_date = $8::date
        AND o.status = 'applied'`
    : "";

  const teacherExpression = isOneTime
    ? "COALESCE(o.teacher_id, t.teacher_id)"
    : "t.teacher_id";

  const classroomExpression = isOneTime
    ? "COALESCE(o.classroom_id, t.classroom_id)"
    : "t.classroom_id";

  const startExpression = isOneTime
    ? "COALESCE(o.start_time, t.start_time)"
    : "t.start_time";

  const endExpression = isOneTime
    ? "COALESCE(o.end_time, t.end_time)"
    : "t.end_time";

  const params = [
    timetable.day_of_week,
    timetable.id,
    candidate.teacher_id,
    candidate.classroom_id,
    candidate.start_time,
    candidate.end_time,
    timetable.course_id,
    ...(isOneTime ? [request.unavailable_date] : []),
  ];

  const result = await client.query(
    `SELECT t.id
     FROM timetables t
     ${overrideJoin}
     WHERE t.id <> $2
       AND t.day_of_week = $1
       AND (
         ${teacherExpression} = $3
         OR (
           $4::integer IS NOT NULL
           AND ${classroomExpression} = $4
         )
         OR t.course_id = $7
       )
       AND ${startExpression} < $6::time
       AND ${endExpression} > $5::time
     LIMIT 1`,
    params
  );

  if (result.rows.length > 0) return true;

  const unavailabilityResult = await client.query(
    `SELECT id
     FROM campus_change_requests
     WHERE unavailable_faculty_id = $1
       AND id <> $2
       AND status IN ('pending', 'approved')
       AND (
         (
           scope = 'recurring'
           AND day_of_week = $3
         )
         OR (
           scope = 'one_time'
           AND $4::date IS NOT NULL
           AND unavailable_date = $4::date
         )
       )
       AND (
         unavailable_start_time IS NULL
         OR (
           unavailable_start_time < $6::time
           AND unavailable_end_time > $5::time
         )
       )
     LIMIT 1`,
    [
      candidate.teacher_id,
      request.id,
      timetable.day_of_week,
      isOneTime ? request.unavailable_date : null,
      candidate.start_time,
      candidate.end_time,
    ]
  );

  return unavailabilityResult.rows.length > 0;
};

const createSuggestions = async (
  client,
  request,
  timetable,
  teachers,
  classrooms,
  slotStarts
) => {
  const suggestions = [];

  const duration =
    timeToSeconds(timetable.end_time) -
    timeToSeconds(timetable.start_time);

  const rooms = [
    ...classrooms.filter(
      (room) => room.id === timetable.classroom_id
    ),
    ...classrooms.filter(
      (room) => room.id !== timetable.classroom_id
    ),
  ];

  const addSuggestion = async (teacher, room, start, end, type) => {
    if (suggestions.length >= 3) return;

    const candidate = {
      teacher_id: teacher.id,
      classroom_id: room ? room.id : null,
      start_time: start,
      end_time: end,
    };

    const conflict = await hasScheduleConflict(
      client,
      request,
      timetable,
      candidate
    );

    if (conflict) return;

    const duplicate = suggestions.some(
      (item) =>
        item.teacher_id === teacher.id &&
        item.classroom_id === candidate.classroom_id &&
        item.start_time === start &&
        item.end_time === end
    );

    if (duplicate) return;

    suggestions.push({
      type,
      teacher_id: teacher.id,
      teacher_name: teacher.name,
      employee_code: teacher.employee_code,
      classroom_id: candidate.classroom_id,
      room_number: room?.room_number || null,
      building: room?.building || null,
      day_of_week: timetable.day_of_week,
      start_time: start,
      end_time: end,
    });
  };

  // Priority 1: replacement faculty, same time and classroom.
  for (const teacher of teachers) {
    await addSuggestion(
      teacher,
      rooms[0] || null,
      timetable.start_time,
      timetable.end_time,
      "replacement_faculty"
    );

    if (suggestions.length >= 3) return suggestions;
  }

  // Priority 2: replacement faculty and alternative classroom.
  for (const teacher of teachers) {
    for (const room of rooms.slice(1)) {
      await addSuggestion(
        teacher,
        room,
        timetable.start_time,
        timetable.end_time,
        "replacement_faculty_and_classroom"
      );

      if (suggestions.length >= 3) return suggestions;
    }
  }

  // Priority 3: alternative time, faculty and classroom.
  for (const start of slotStarts) {
    if (suggestions.length >= 3) break;
    if (start === timetable.start_time) continue;

    const startSeconds = timeToSeconds(start);
    const endSeconds = startSeconds + duration;

    if (endSeconds > 24 * 3600) continue;

    const end = secondsToTime(endSeconds);

    for (const teacher of teachers) {
      for (const room of rooms) {
        await addSuggestion(
          teacher,
          room,
          start,
          end,
          "alternative_time_faculty_and_classroom"
        );

        if (suggestions.length >= 3) return suggestions;
      }
    }
  }

  return suggestions;
};

const analyzeRequest = async (client, request) => {
  const affectedClasses = await getAffectedClasses(client, request);

  const teachers = await facultyCandidates(
    client,
    request.unavailable_faculty_id
  );

  const classrooms = await classroomCandidates(client);

  const day =
    request.scope === "one_time"
      ? getDayFromDate(request.unavailable_date)
      : normalizeDay(request.day_of_week);

  if (!day) {
    throwError("A valid weekday is required for impact analysis.");
  }

  const slotsResult = await client.query(
    `SELECT DISTINCT
       TO_CHAR(start_time, 'HH24:MI:SS') AS start_time
     FROM timetables
     WHERE day_of_week = $1
     ORDER BY start_time`,
    [day]
  );

  const slotStarts = slotsResult.rows.map(
    (row) => row.start_time
  );

  const impacts = [];

  for (const timetable of affectedClasses) {
    const suggestions = await createSuggestions(
      client,
      request,
      timetable,
      teachers,
      classrooms,
      slotStarts
    );

    impacts.push({
      timetable,
      suggestions,
    });
  }

  return impacts;
};

const createRequest = async (input, userId) => {
  const client = await db.connect();

  try {
    await client.query("BEGIN");

    if (!["one_time", "recurring"].includes(input.scope)) {
      throwError("Invalid request scope.");
    }

    if (
      !input.unavailable_faculty_id ||
      !Number.isInteger(Number(input.unavailable_faculty_id))
    ) {
      throwError("A valid unavailable faculty member is required.");
    }

    if (!input.reason || !input.reason.trim()) {
      throwError("Please provide a reason for unavailability.");
    }

    let requestDay = null;

    if (input.scope === "one_time") {
      // Validate the date, but do not store its weekday.
      // The database constraint requires day_of_week to be NULL.
      getDayFromDate(input.unavailable_date);
      requestDay = null;
    } else {
      requestDay = normalizeDay(input.day_of_week);

      if (!requestDay) {
        throwError(
          "Please provide a valid weekday for recurring unavailability."
        );
      }
    }

    if (
      (input.unavailable_start_time && !input.unavailable_end_time) ||
      (!input.unavailable_start_time && input.unavailable_end_time)
    ) {
      throwError(
        "Provide both start time and end time, or leave both empty."
      );
    }

    if (
      input.unavailable_start_time &&
      timeToSeconds(input.unavailable_start_time) >=
        timeToSeconds(input.unavailable_end_time)
    ) {
      throwError(
        "Unavailability end time must be later than start time."
      );
    }

    const facultyResult = await client.query(
      `SELECT id, name, status
       FROM faculty
       WHERE id = $1
       FOR UPDATE`,
      [input.unavailable_faculty_id]
    );

    if (
      facultyResult.rows.length === 0 ||
      facultyResult.rows[0].status !== "active"
    ) {
      throwError(
        "The selected faculty member is not active or does not exist."
      );
    }

    const insertResult = await client.query(
      `INSERT INTO campus_change_requests (
         scope,
         unavailable_faculty_id,
         unavailable_date,
         day_of_week,
         unavailable_start_time,
         unavailable_end_time,
         reason,
         created_by
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING *`,
      [
        input.scope,
        input.unavailable_faculty_id,
        input.scope === "one_time" ? input.unavailable_date : null,
        requestDay,
        input.unavailable_start_time || null,
        input.unavailable_end_time || null,
        input.reason.trim(),
        userId,
      ]
    );

    const request = insertResult.rows[0];

    // For one-time requests, analyzeRequest derives the weekday
    // from unavailable_date. It does not need day_of_week stored.
    const impacts = await analyzeRequest(client, request);

    for (const impact of impacts) {
      await client.query(
        `INSERT INTO campus_change_impacts (
           request_id,
           timetable_id,
           original_snapshot,
           suggestions,
           status
         )
         VALUES ($1, $2, $3::jsonb, $4::jsonb, $5)`,
        [
          request.id,
          impact.timetable.id,
          JSON.stringify(impact.timetable),
          JSON.stringify(impact.suggestions),
          impact.suggestions.length ? "suggested" : "unresolved",
        ]
      );
    }

    await client.query("COMMIT");

    return {
      request,
      affected_count: impacts.length,
      suggested_count: impacts.filter(
        (impact) => impact.suggestions.length > 0
      ).length,
      unresolved_count: impacts.filter(
        (impact) => impact.suggestions.length === 0
      ).length,
      impacts,
    };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};

const approveRequest = async (requestId, selections, userId) => {
  const client = await db.connect();

  try {
    await client.query("BEGIN");

    const requestResult = await client.query(
      `SELECT *
       FROM campus_change_requests
       WHERE id = $1
       FOR UPDATE`,
      [requestId]
    );

    if (requestResult.rows.length === 0) {
      throwError("Campus impact request not found.", 404);
    }

    const request = requestResult.rows[0];

    if (request.status !== "pending") {
      throwError(
        `This request has already been ${request.status}.`,
        409
      );
    }

    const impactsResult = await client.query(
      `SELECT
         id,
         timetable_id,
         original_snapshot,
         suggestions,
         status
       FROM campus_change_impacts
       WHERE request_id = $1
       ORDER BY id
       FOR UPDATE`,
      [requestId]
    );

    const impacts = impactsResult.rows;

    // Prevent approval when the request has no affected timetable entries.
    if (impacts.length === 0) {
      throwError(
        "No affected timetable entries were found. This request cannot be approved.",
        409
      );
    }

    for (const impact of impacts) {
      const selection = selections?.[String(impact.id)];

      if (
        !Number.isInteger(selection) ||
        selection < 0 ||
        !Array.isArray(impact.suggestions) ||
        !impact.suggestions[selection]
      ) {
        throwError(
          `Select a valid suggestion for affected timetable entry ${impact.timetable_id}.`
        );
      }
    }

    const appliedChanges = [];

    for (const impact of impacts) {
      const suggestion =
        impact.suggestions[selections[String(impact.id)]];

      const timetableResult = await client.query(
        `SELECT
           id,
           course_id,
           subject_id,
           teacher_id,
           classroom_id,
           day_of_week,
           TO_CHAR(start_time, 'HH24:MI:SS') AS start_time,
           TO_CHAR(end_time, 'HH24:MI:SS') AS end_time
         FROM timetables
         WHERE id = $1
         FOR UPDATE`,
        [impact.timetable_id]
      );

      if (timetableResult.rows.length === 0) {
        throwError(
          `Timetable entry ${impact.timetable_id} no longer exists.`,
          409
        );
      }

      const timetable = timetableResult.rows[0];
      const original = impact.original_snapshot;

      if (
        Number(original.teacher_id) !== Number(timetable.teacher_id) ||
        Number(original.course_id) !== Number(timetable.course_id) ||
        original.day_of_week !== timetable.day_of_week ||
        original.start_time !== timetable.start_time ||
        original.end_time !== timetable.end_time ||
        (
          original.classroom_id == null
            ? timetable.classroom_id != null
            : Number(original.classroom_id) !== Number(timetable.classroom_id)
        )
      ) {
        throwError(
          `Timetable entry ${timetable.id} changed after analysis. Create a new impact request and review its updated suggestions.`,
          409
        );
      }

      const candidate = {
        teacher_id: Number(suggestion.teacher_id),
        classroom_id:
          suggestion.classroom_id == null
            ? null
            : Number(suggestion.classroom_id),
        start_time: suggestion.start_time,
        end_time: suggestion.end_time,
      };

      const conflict = await hasScheduleConflict(
        client,
        request,
        timetable,
        candidate
      );

      if (conflict) {
        throwError(
          `The selected alternative for timetable entry ${timetable.id} now has a scheduling conflict. Please analyze the request again.`,
          409
        );
      }

      const teacherResult = await client.query(
        `SELECT id
         FROM faculty
         WHERE id = $1
           AND status = 'active'`,
        [candidate.teacher_id]
      );

      if (teacherResult.rows.length === 0) {
        throwError(
          `The selected replacement faculty for timetable entry ${timetable.id} is no longer active.`,
          409
        );
      }

      if (candidate.classroom_id !== null) {
        const classroomResult = await client.query(
          `SELECT id
           FROM classrooms
           WHERE id = $1`,
          [candidate.classroom_id]
        );

        if (classroomResult.rows.length === 0) {
          throwError(
            `The selected classroom for timetable entry ${timetable.id} no longer exists.`,
            409
          );
        }
      }

      if (request.scope === "one_time") {
        const overrideResult = await client.query(
          `INSERT INTO timetable_overrides (
             timetable_id,
             occurrence_date,
             teacher_id,
             classroom_id,
             start_time,
             end_time,
             reason,
             change_request_id,
             status,
             created_by
           )
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'applied', $9)
           ON CONFLICT (timetable_id, occurrence_date)
           DO UPDATE SET
             teacher_id = EXCLUDED.teacher_id,
             classroom_id = EXCLUDED.classroom_id,
             start_time = EXCLUDED.start_time,
             end_time = EXCLUDED.end_time,
             reason = EXCLUDED.reason,
             change_request_id = EXCLUDED.change_request_id,
             status = 'applied',
             created_by = EXCLUDED.created_by
           WHERE timetable_overrides.status = 'cancelled'
           RETURNING id`,
          [
            timetable.id,
            request.unavailable_date,
            candidate.teacher_id,
            candidate.classroom_id,
            candidate.start_time,
            candidate.end_time,
            request.reason,
            request.id,
            userId,
          ]
        );

        if (overrideResult.rows.length === 0) {
          throwError(
            `An active override already exists for timetable entry ${timetable.id} on ${request.unavailable_date}.`,
            409
          );
        }

        appliedChanges.push({
          impact_id: impact.id,
          timetable_id: timetable.id,
          override_id: overrideResult.rows[0].id,
          scope: "one_time",
        });
      } else {
        await client.query(
          `UPDATE timetables
           SET
             teacher_id = $1,
             classroom_id = $2,
             start_time = $3,
             end_time = $4
           WHERE id = $5`,
          [
            candidate.teacher_id,
            candidate.classroom_id,
            candidate.start_time,
            candidate.end_time,
            timetable.id,
          ]
        );

        appliedChanges.push({
          impact_id: impact.id,
          timetable_id: timetable.id,
          scope: "recurring",
        });
      }

      await client.query(
        `UPDATE campus_change_impacts
         SET status = 'applied'
         WHERE id = $1`,
        [impact.id]
      );
    }

    const updatedRequest = await client.query(
      `UPDATE campus_change_requests
       SET status = 'approved',
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $1
       RETURNING *`,
      [requestId]
    );

    await client.query("COMMIT");

    return {
      request: updatedRequest.rows[0],
      applied_count: appliedChanges.length,
      changes: appliedChanges,
    };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};

const rejectRequest = async (requestId) => {
  const client = await db.connect();

  try {
    await client.query("BEGIN");

    const result = await client.query(
      `SELECT id, status
       FROM campus_change_requests
       WHERE id = $1
       FOR UPDATE`,
      [requestId]
    );

    if (result.rows.length === 0) {
      throwError("Campus impact request not found.", 404);
    }

    if (result.rows[0].status !== "pending") {
      throwError(
        `This request has already been ${result.rows[0].status}.`,
        409
      );
    }

    const updated = await client.query(
      `UPDATE campus_change_requests
       SET status = 'rejected',
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $1
       RETURNING *`,
      [requestId]
    );

    await client.query("COMMIT");

    return updated.rows[0];
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};

module.exports = {
  createRequest,
  approveRequest,
  rejectRequest,
  normalizeDay,
};