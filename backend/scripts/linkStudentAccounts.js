
require("dotenv").config();

const { pool: db } = require("../config/supabase");

const TABLE = "public.students";
const USER_TABLE = "public.users";

async function linkStudentAccounts() {
  const client = await db.connect();

  let transactionStarted = false;

  try {
    console.log("EduNexus Student Account Linking");
    console.log("--------------------------------");
    console.log("Mode: DATABASE MIGRATION\n");

    await client.query("BEGIN");
    transactionStarted = true;

    // Prevent concurrent writes while checking and updating mappings.
    await client.query(`
      LOCK TABLE public.users, public.students
      IN SHARE ROW EXCLUSIVE MODE
    `);

    // 1. Verify both tables exist.
    const tablesResult = await client.query(`
      SELECT
        to_regclass('public.users') AS users_table,
        to_regclass('public.students') AS students_table
    `);

    if (
      !tablesResult.rows[0].users_table ||
      !tablesResult.rows[0].students_table
    ) {
      throw new Error("Required users or students table is missing.");
    }

    console.log("✓ Users and students tables found");

    // 2. Verify primary key types.
    const idTypes = await client.query(`
      SELECT table_name, data_type
      FROM information_schema.columns
      WHERE table_schema = 'public'
        AND (
          (table_name = 'users' AND column_name = 'id')
          OR
          (table_name = 'students' AND column_name = 'id')
        )
    `);

    for (const table of ["users", "students"]) {
      const column = idTypes.rows.find(
        (row) => row.table_name === table
      );

      if (!column || column.data_type !== "integer") {
        throw new Error(
          `Unexpected ${table}.id definition. Expected integer.`
        );
      }
    }

    // 3. Refuse ambiguous email matches.
    for (const table of ["users", "students"]) {
      const duplicates = await client.query(`
        SELECT COUNT(*)::integer AS duplicate_groups
        FROM (
          SELECT LOWER(TRIM(email))
          FROM public.${table}
          WHERE email IS NOT NULL
          GROUP BY LOWER(TRIM(email))
          HAVING COUNT(*) > 1
        ) duplicate_emails
      `);

      if (duplicates.rows[0].duplicate_groups > 0) {
        throw new Error(
          `Duplicate normalized emails detected in ${table}. Migration stopped.`
        );
      }
    }

    console.log("✓ No duplicate normalized emails");

    // 4. Add the nullable relationship column if necessary.
    await client.query(`
      ALTER TABLE public.students
      ADD COLUMN IF NOT EXISTS user_id INTEGER
    `);

    const userIdColumn = await client.query(`
      SELECT data_type, is_nullable
      FROM information_schema.columns
      WHERE table_schema = 'public'
        AND table_name = 'students'
        AND column_name = 'user_id'
    `);

    if (
      !userIdColumn.rows[0] ||
      userIdColumn.rows[0].data_type !== "integer" ||
      userIdColumn.rows[0].is_nullable !== "YES"
    ) {
      throw new Error(
        "students.user_id must be a nullable integer."
      );
    }

    console.log("✓ students.user_id column verified");

    // 5. Inspect existing mappings before backfilling.
    const invalidMappings = await client.query(`
      SELECT COUNT(*)::integer AS total
      FROM public.students s
      LEFT JOIN public.users u
        ON u.id = s.user_id
      WHERE s.user_id IS NOT NULL
        AND (
          u.id IS NULL
          OR u.role <> 'student'
          OR LOWER(TRIM(u.email)) <> LOWER(TRIM(s.email))
        )
    `);

    if (invalidMappings.rows[0].total > 0) {
      throw new Error(
        "Existing student account mappings are inconsistent. No mappings were changed."
      );
    }

    const duplicateMappings = await client.query(`
      SELECT COUNT(*)::integer AS total
      FROM (
        SELECT user_id
        FROM public.students
        WHERE user_id IS NOT NULL
        GROUP BY user_id
        HAVING COUNT(*) > 1
      ) duplicates
    `);

    if (duplicateMappings.rows[0].total > 0) {
      throw new Error(
        "An account is already linked to multiple student records."
      );
    }

    // 6. Check existing mappings against email-based matches.
    const conflictingMatches = await client.query(`
      SELECT COUNT(*)::integer AS total
      FROM public.students s
      JOIN public.users u
        ON LOWER(TRIM(u.email)) = LOWER(TRIM(s.email))
       AND u.role = 'student'
      WHERE s.user_id IS NOT NULL
        AND s.user_id <> u.id
    `);

    if (conflictingMatches.rows[0].total > 0) {
      throw new Error(
        "An existing student mapping conflicts with an email match."
      );
    }

    // 7. Backfill exact normalized email matches.
    const backfillResult = await client.query(`
      UPDATE public.students s
      SET user_id = u.id
      FROM public.users u
      WHERE LOWER(TRIM(s.email)) = LOWER(TRIM(u.email))
        AND u.role = 'student'
        AND s.user_id IS NULL
      RETURNING s.id
    `);

    console.log(
      `✓ Email-based account links created: ${backfillResult.rowCount}`
    );

    // 8. Add and verify the foreign key.
    const fkResult = await client.query(`
      SELECT
        c.conname,
        c.confrelid = 'public.users'::regclass AS references_users,
        c.confdeltype = 'n' AS delete_sets_null,
        ARRAY(
          SELECT a.attname
          FROM unnest(c.conkey) WITH ORDINALITY k(attnum, ordinality)
          JOIN pg_attribute a
            ON a.attrelid = c.conrelid
           AND a.attnum = k.attnum
          ORDER BY k.ordinality
        ) AS local_columns,
        ARRAY(
          SELECT a.attname
          FROM unnest(c.confkey) WITH ORDINALITY k(attnum, ordinality)
          JOIN pg_attribute a
            ON a.attrelid = c.confrelid
           AND a.attnum = k.attnum
          ORDER BY k.ordinality
        ) AS referenced_columns
      FROM pg_constraint c
      WHERE c.conrelid = 'public.students'::regclass
        AND c.contype = 'f'
    `);

    const existingForeignKey = fkResult.rows.find(
      (row) =>
        row.references_users &&
        row.delete_sets_null &&
        JSON.stringify(row.local_columns) === JSON.stringify(["user_id"]) &&
        JSON.stringify(row.referenced_columns) === JSON.stringify(["id"])
    );

    if (!existingForeignKey) {
      await client.query(`
        ALTER TABLE public.students
        ADD CONSTRAINT students_user_id_fkey
        FOREIGN KEY (user_id)
        REFERENCES public.users(id)
        ON DELETE SET NULL
      `);
    }

    console.log("✓ Foreign key verified");

    // 9. Add and verify uniqueness.
    const uniqueResult = await client.query(`
      SELECT
        c.conname,
        ARRAY(
          SELECT a.attname
          FROM unnest(c.conkey) WITH ORDINALITY k(attnum, ordinality)
          JOIN pg_attribute a
            ON a.attrelid = c.conrelid
           AND a.attnum = k.attnum
          ORDER BY k.ordinality
        ) AS columns
      FROM pg_constraint c
      WHERE c.conrelid = 'public.students'::regclass
        AND c.contype = 'u'
    `);

    const hasUniqueConstraint = uniqueResult.rows.some(
      (row) =>
        JSON.stringify(row.columns) === JSON.stringify(["user_id"])
    );

    if (!hasUniqueConstraint) {
      await client.query(`
        ALTER TABLE public.students
        ADD CONSTRAINT students_user_id_key
        UNIQUE (user_id)
      `);
    }

    console.log("✓ Unique account relationship verified");

    // 10. Verify final mapping.
    const verification = await client.query(`
      SELECT
        COUNT(*) FILTER (
          WHERE user_id IS NOT NULL
        )::integer AS linked_students,
        COUNT(*) FILTER (
          WHERE user_id IS NULL
        )::integer AS unlinked_students
      FROM public.students
    `);

    const result = verification.rows[0];

    const integrityCheck = await client.query(`
      SELECT COUNT(*)::integer AS invalid_links
      FROM public.students s
      LEFT JOIN public.users u ON u.id = s.user_id
      WHERE s.user_id IS NOT NULL
        AND (
          u.id IS NULL
          OR u.role <> 'student'
          OR LOWER(TRIM(u.email)) <> LOWER(TRIM(s.email))
        )
    `);

    if (integrityCheck.rows[0].invalid_links !== 0) {
      throw new Error("Final account-link integrity check failed.");
    }

    await client.query("COMMIT");
    transactionStarted = false;

    console.log("\nMigration summary");
    console.log("-----------------");
    console.log("Linked student records:", result.linked_students);
    console.log("Unlinked student records:", result.unlinked_students);
    console.log("Invalid account links:", integrityCheck.rows[0].invalid_links);

    console.log("\n✓ Student account relationship created successfully.");
    console.log("✓ Existing student records were preserved.");
  } catch (error) {
    if (transactionStarted) {
      try {
        await client.query("ROLLBACK");
        console.error("\n✓ Transaction rolled back.");
      } catch (rollbackError) {
        console.error("Rollback failed:", rollbackError.message);
      }
    }

    console.error("\nSTUDENT ACCOUNT MIGRATION FAILED:");
    console.error(error.message);

    process.exitCode = 1;
  } finally {
    client.release();

    try {
      await db.end();
    } catch (error) {
      console.error("Database shutdown failed:", error.message);
      process.exitCode = 1;
    }
  }
}

linkStudentAccounts();