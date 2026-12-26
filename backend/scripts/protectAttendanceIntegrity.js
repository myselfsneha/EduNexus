
require("dotenv").config();

const { pool: db } = require("../config/supabase");

async function protectAttendanceIntegrity() {
  let client;
  let transactionStarted = false;

  try {
    client = await db.connect();

    console.log("EduNexus Attendance Integrity Migration");
    console.log("---------------------------------------");
    console.log("Mode: DATABASE MIGRATION\n");

    await client.query("BEGIN");
    transactionStarted = true;

    await client.query(`
      LOCK TABLE public.students, public.attendance
      IN SHARE ROW EXCLUSIVE MODE
    `);

    // 1. Verify required tables.
    const tables = await client.query(`
      SELECT
        to_regclass('public.students') AS students,
        to_regclass('public.attendance') AS attendance
    `);

    if (!tables.rows[0].students || !tables.rows[0].attendance) {
      throw new Error("Required database tables are missing.");
    }

    console.log("✓ Students and attendance tables found");

    // 2. Verify required column definitions.
    const columns = await client.query(`
      SELECT
        table_name,
        column_name,
        data_type,
        is_nullable,
        column_default,
        is_identity,
        identity_generation
      FROM information_schema.columns
      WHERE table_schema = 'public'
        AND (
          (table_name = 'students' AND column_name = 'id')
          OR
          (table_name = 'attendance' AND column_name IN (
            'id', 'student_id', 'status', 'date', 'created_at'
          ))
        )
    `);

    const expected = {
      "students.id": "integer",
      "attendance.id": "integer",
      "attendance.student_id": "integer",
      "attendance.status": "text",
      "attendance.date": "date",
      "attendance.created_at": "timestamp without time zone",
    };

    for (const [key, expectedType] of Object.entries(expected)) {
      const [table, column] = key.split(".");

      const actual = columns.rows.find(
        (row) =>
          row.table_name === table &&
          row.column_name === column
      );

      if (!actual || actual.data_type !== expectedType) {
        throw new Error(
          `Unexpected column definition: ${key}. Expected ${expectedType}.`
        );
      }

      if (
        ["id", "student_id", "status", "date"].includes(column) &&
        actual.is_nullable !== "NO"
      ) {
        throw new Error(`${key} must be NOT NULL.`);
      }
    }

    const attendanceId = columns.rows.find(
      (row) =>
        row.table_name === "attendance" &&
        row.column_name === "id"
    );

    if (
      attendanceId.is_identity !== "YES" ||
      attendanceId.identity_generation !== "BY DEFAULT"
    ) {
      throw new Error(
        "attendance.id identity configuration differs from the verified schema."
      );
    }

    const createdAt = columns.rows.find(
      (row) =>
        row.table_name === "attendance" &&
        row.column_name === "created_at"
    );

    if (createdAt.column_default !== "CURRENT_TIMESTAMP") {
      throw new Error(
        "attendance.created_at default differs from the verified schema."
      );
    }

    console.log("✓ Required column definitions verified");
    console.log("✓ Identity and timestamp defaults preserved");

    // 3. Check orphaned attendance records.
    const orphaned = await client.query(`
      SELECT COUNT(*)::integer AS total
      FROM public.attendance a
      LEFT JOIN public.students s ON s.id = a.student_id
      WHERE s.id IS NULL
    `);

    if (orphaned.rows[0].total > 0) {
      throw new Error(
        `${orphaned.rows[0].total} orphaned attendance records found.`
      );
    }

    console.log("✓ No orphaned attendance records");

    // 4. Check duplicate student/date combinations.
    const duplicates = await client.query(`
      SELECT COUNT(*)::integer AS total
      FROM (
        SELECT student_id, date
        FROM public.attendance
        GROUP BY student_id, date
        HAVING COUNT(*) > 1
      ) duplicate_records
    `);

    if (duplicates.rows[0].total > 0) {
      throw new Error(
        `${duplicates.rows[0].total} duplicate attendance combinations found.`
      );
    }

    console.log("✓ No duplicate student/date records");

    // 5. Inspect existing foreign keys.
    // Cast attribute names to text for reliable Node.js array parsing.
    const foreignKeys = await client.query(`
      SELECT
        c.conname,
        c.confrelid = 'public.students'::regclass AS references_students,
        c.confdeltype,
        c.convalidated,
        ARRAY(
          SELECT a.attname::text
          FROM unnest(c.conkey) WITH ORDINALITY k(attnum, ordinality)
          JOIN pg_attribute a
            ON a.attrelid = c.conrelid
           AND a.attnum = k.attnum
          ORDER BY k.ordinality
        )::text[] AS local_columns,
        ARRAY(
          SELECT a.attname::text
          FROM unnest(c.confkey) WITH ORDINALITY k(attnum, ordinality)
          JOIN pg_attribute a
            ON a.attrelid = c.confrelid
           AND a.attnum = k.attnum
          ORDER BY k.ordinality
        )::text[] AS referenced_columns
      FROM pg_constraint c
      WHERE c.conrelid = 'public.attendance'::regclass
        AND c.contype = 'f'
    `);

    const matchingForeignKey = foreignKeys.rows.find(
      (row) =>
        row.references_students &&
        JSON.stringify(row.local_columns) ===
          JSON.stringify(["student_id"]) &&
        JSON.stringify(row.referenced_columns) ===
          JSON.stringify(["id"])
    );

    if (matchingForeignKey) {
      if (
        matchingForeignKey.confdeltype !== "r" ||
        !matchingForeignKey.convalidated
      ) {
        throw new Error(
          "An attendance/student foreign key exists with an incompatible delete action or validation state."
        );
      }
    } else {
      if (
        foreignKeys.rows.some(
          (row) => row.conname === "attendance_student_id_fkey"
        )
      ) {
        throw new Error(
          "The expected foreign key name is already used by another constraint."
        );
      }

      await client.query(`
        ALTER TABLE public.attendance
        ADD CONSTRAINT attendance_student_id_fkey
        FOREIGN KEY (student_id)
        REFERENCES public.students(id)
        ON DELETE RESTRICT
      `);
    }

    console.log("✓ Attendance/student foreign key verified");

    // 6. Inspect existing unique constraints.
    const uniqueConstraints = await client.query(`
      SELECT
        c.conname,
        c.convalidated,
        ARRAY(
          SELECT a.attname::text
          FROM unnest(c.conkey) WITH ORDINALITY k(attnum, ordinality)
          JOIN pg_attribute a
            ON a.attrelid = c.conrelid
           AND a.attnum = k.attnum
          ORDER BY k.ordinality
        )::text[] AS columns
      FROM pg_constraint c
      WHERE c.conrelid = 'public.attendance'::regclass
        AND c.contype = 'u'
    `);

    const matchingUnique = uniqueConstraints.rows.find(
      (row) =>
        JSON.stringify(row.columns) ===
        JSON.stringify(["student_id", "date"])
    );

    if (matchingUnique) {
      if (!matchingUnique.convalidated) {
        throw new Error(
          "The existing student/date unique constraint is not validated."
        );
      }
    } else {
      if (
        uniqueConstraints.rows.some(
          (row) => row.conname === "attendance_student_date_key"
        )
      ) {
        throw new Error(
          "The expected unique constraint name is already in use."
        );
      }

      await client.query(`
        ALTER TABLE public.attendance
        ADD CONSTRAINT attendance_student_date_key
        UNIQUE (student_id, date)
      `);
    }

    console.log("✓ Unique student/date constraint verified");

    // 7. Final structural verification.
    const finalForeignKeys = await client.query(`
      SELECT
        c.confdeltype,
        c.convalidated,
        ARRAY(
          SELECT a.attname::text
          FROM unnest(c.conkey) WITH ORDINALITY k(attnum, ordinality)
          JOIN pg_attribute a
            ON a.attrelid = c.conrelid
           AND a.attnum = k.attnum
          ORDER BY k.ordinality
        )::text[] AS local_columns,
        ARRAY(
          SELECT a.attname::text
          FROM unnest(c.confkey) WITH ORDINALITY k(attnum, ordinality)
          JOIN pg_attribute a
            ON a.attrelid = c.confrelid
           AND a.attnum = k.attnum
          ORDER BY k.ordinality
        )::text[] AS referenced_columns
      FROM pg_constraint c
      WHERE c.conrelid = 'public.attendance'::regclass
        AND c.confrelid = 'public.students'::regclass
        AND c.contype = 'f'
    `);

    const validForeignKey = finalForeignKeys.rows.some(
      (row) =>
        row.confdeltype === "r" &&
        row.convalidated &&
        JSON.stringify(row.local_columns) ===
          JSON.stringify(["student_id"]) &&
        JSON.stringify(row.referenced_columns) ===
          JSON.stringify(["id"])
    );

    const finalUnique = await client.query(`
      SELECT
        c.convalidated,
        ARRAY(
          SELECT a.attname::text
          FROM unnest(c.conkey) WITH ORDINALITY k(attnum, ordinality)
          JOIN pg_attribute a
            ON a.attrelid = c.conrelid
           AND a.attnum = k.attnum
          ORDER BY k.ordinality
        )::text[] AS columns
      FROM pg_constraint c
      WHERE c.conrelid = 'public.attendance'::regclass
        AND c.contype = 'u'
    `);

    const validUnique = finalUnique.rows.some(
      (row) =>
        row.convalidated &&
        JSON.stringify(row.columns) ===
          JSON.stringify(["student_id", "date"])
    );

    if (!validForeignKey || !validUnique) {
      throw new Error(
        "Final attendance constraint verification failed."
      );
    }

    const finalCheck = await client.query(`
      SELECT
        COUNT(*)::integer AS total_records,
        COUNT(DISTINCT student_id)::integer AS students_with_attendance
      FROM public.attendance
    `);

    await client.query("COMMIT");
    transactionStarted = false;

    console.log("\nMigration summary");
    console.log("-----------------");
    console.log("Attendance records:", finalCheck.rows[0].total_records);
    console.log(
      "Students with attendance:",
      finalCheck.rows[0].students_with_attendance
    );
    console.log("Foreign key: VERIFIED");
    console.log("Delete action: RESTRICT");
    console.log("Unique student/date constraint: VERIFIED");

    console.log("\n✓ Attendance integrity migration completed.");
    console.log("✓ Existing attendance records preserved.");
  } catch (error) {
    if (client && transactionStarted) {
      try {
        await client.query("ROLLBACK");
        console.error("\n✓ Transaction rolled back.");
      } catch (rollbackError) {
        console.error("Rollback failed:", rollbackError.message);
      }
    }

    console.error("\nATTENDANCE MIGRATION FAILED:");
    console.error(error.message);

    process.exitCode = 1;
  } finally {
    if (client) {
      client.release();
    }

    try {
      await db.end();
    } catch (error) {
      console.error("Database shutdown failed:", error.message);
      process.exitCode = 1;
    }
  }
}

protectAttendanceIntegrity();