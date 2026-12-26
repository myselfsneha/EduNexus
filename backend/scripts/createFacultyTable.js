
require("dotenv").config();

const { pool: db } = require("../config/supabase");

const REQUIRED_COLUMNS = {
  id: { type: "integer", nullable: false },
  user_id: { type: "integer", nullable: true },
  employee_code: { type: "character varying", nullable: true },
  name: { type: "character varying", nullable: false },
  email: { type: "character varying", nullable: false },
  phone: { type: "character varying", nullable: true },
  department: { type: "character varying", nullable: true },
  designation: { type: "character varying", nullable: true },
  status: { type: "text", nullable: false },
  created_at: { type: "timestamp without time zone", nullable: true },
  updated_at: { type: "timestamp without time zone", nullable: true },
};

const EXPECTED_INDEXES = [
  { column: "user_id", unique: true },
  { column: "employee_code", unique: true },
  { column: "email", unique: true },
  { column: "department", unique: false },
  { column: "status", unique: false },
];

async function verifyFacultyTable() {
  let failedChecks = 0;

  try {
    console.log("EduNexus Faculty Schema Verification");
    console.log("------------------------------------");
    console.log("Mode: READ-ONLY\n");

    // 1. Verify table existence.
    const tableResult = await db.query(`
      SELECT to_regclass('public.faculty') AS table_name
    `);

    if (!tableResult.rows[0].table_name) {
      throw new Error("Faculty table does not exist in Supabase.");
    }

    console.log("✓ Faculty table: FOUND");

    // 2. Verify column names, types and nullability.
    const columnsResult = await db.query(`
      SELECT
        column_name,
        data_type,
        is_nullable
      FROM information_schema.columns
      WHERE table_schema = 'public'
        AND table_name = 'faculty'
      ORDER BY ordinal_position
    `);

    const existingColumns = new Map(
      columnsResult.rows.map((column) => [
        column.column_name,
        column,
      ])
    );

    const missingColumns = [];
    const mismatchedColumns = [];

    for (const [name, expected] of Object.entries(REQUIRED_COLUMNS)) {
      const actual = existingColumns.get(name);

      if (!actual) {
        missingColumns.push(name);
        continue;
      }

      if (
        actual.data_type !== expected.type ||
        (actual.is_nullable === "YES") !== expected.nullable
      ) {
        mismatchedColumns.push({
          name,
          expected,
          actual: {
            type: actual.data_type,
            nullable: actual.is_nullable === "YES",
          },
        });
      }
    }

    if (missingColumns.length) {
      failedChecks++;
      console.error("✗ Missing columns:", missingColumns.join(", "));
    }

    if (mismatchedColumns.length) {
      failedChecks++;

      console.error("\n✗ Column definition mismatches:");

      for (const item of mismatchedColumns) {
        console.error(
          `- ${item.name}: expected ${item.expected.type}, nullable=${item.expected.nullable}; found ${item.actual.type}, nullable=${item.actual.nullable}`
        );
      }
    }

    if (!missingColumns.length && !mismatchedColumns.length) {
      console.log("✓ Required columns and definitions verified");
    }

    // 3. Verify primary key.
    // Convert PostgreSQL's array result to JSON so node-postgres
    // returns a proper JavaScript array.
    const primaryKeyResult = await db.query(`
      SELECT
        COALESCE(
          TO_JSON(
            ARRAY_AGG(
              kcu.column_name
              ORDER BY kcu.ordinal_position
            )
          ),
          '[]'::json
        ) AS columns
      FROM information_schema.table_constraints tc
      JOIN information_schema.key_column_usage kcu
        ON tc.constraint_catalog = kcu.constraint_catalog
       AND tc.constraint_schema = kcu.constraint_schema
       AND tc.constraint_name = kcu.constraint_name
       AND tc.table_name = kcu.table_name
      WHERE tc.table_schema = 'public'
        AND tc.table_name = 'faculty'
        AND tc.constraint_type = 'PRIMARY KEY'
    `);

    const primaryKey = primaryKeyResult.rows[0].columns;

    if (
      Array.isArray(primaryKey) &&
      primaryKey.length === 1 &&
      primaryKey[0] === "id"
    ) {
      console.log("✓ Primary key: VERIFIED (id)");
    } else {
      failedChecks++;
      console.error(
        "✗ Unexpected primary key:",
        JSON.stringify(primaryKey)
      );
    }

    // 4. Inspect existing indexes.
    const indexesResult = await db.query(`
      SELECT
        index_class.relname AS index_name,
        index_info.indisunique AS is_unique,
        index_info.indisvalid AS is_valid,
        index_info.indisready AS is_ready,
        index_info.indpred IS NOT NULL AS is_partial,
        index_info.indexprs IS NOT NULL AS has_expressions,
        ARRAY(
          SELECT attribute.attname::text
          FROM UNNEST(index_info.indkey)
            WITH ORDINALITY AS index_column(attnum, ordinality)
          JOIN pg_attribute attribute
            ON attribute.attrelid = table_class.oid
           AND attribute.attnum = index_column.attnum
          WHERE index_column.ordinality <= index_info.indnkeyatts
          ORDER BY index_column.ordinality
        ) AS columns
      FROM pg_class table_class
      JOIN pg_namespace table_schema
        ON table_schema.oid = table_class.relnamespace
      JOIN pg_index index_info
        ON index_info.indrelid = table_class.oid
      JOIN pg_class index_class
        ON index_class.oid = index_info.indexrelid
      WHERE table_schema.nspname = 'public'
        AND table_class.relname = 'faculty'
      ORDER BY index_class.relname
    `);

    console.log("\nExisting indexes:");

    for (const index of indexesResult.rows) {
      console.log(
        `- ${index.index_name}: (${index.columns.join(", ")}) ${
          index.is_unique ? "UNIQUE" : "NON-UNIQUE"
        }${index.is_valid ? "" : " [INVALID]"}`
      );
    }

    // 5. Verify expected index coverage.
    const missingIndexes = EXPECTED_INDEXES.filter((expected) =>
      !indexesResult.rows.some((index) =>
        index.is_valid &&
        index.is_ready &&
        !index.is_partial &&
        !index.has_expressions &&
        index.columns.length === 1 &&
        index.columns[0] === expected.column &&
        index.is_unique === expected.unique
      )
    );

    if (missingIndexes.length) {
      failedChecks++;

      console.error("\n✗ Missing expected indexes:");

      for (const index of missingIndexes) {
        console.error(
          `- ${index.column}: ${index.unique ? "UNIQUE" : "NON-UNIQUE"}`
        );
      }
    } else {
      console.log("\n✓ All expected indexes are present");
    }

    // 6. Final verification summary.
    console.log("\nVerification summary");
    console.log("--------------------");
    console.log("Columns checked:", Object.keys(REQUIRED_COLUMNS).length);
    console.log("Indexes expected:", EXPECTED_INDEXES.length);
    console.log("Failed checks:", failedChecks);

    if (failedChecks > 0) {
      throw new Error("Faculty schema verification failed.");
    }

    console.log("\n✓ Faculty schema verification completed successfully.");
    console.log("✓ Existing faculty records were not modified.");
    console.log("✓ No schema changes were made.");
  } catch (error) {
    console.error("\nFACULTY SCHEMA VERIFICATION FAILED:");
    console.error(error.message);
    process.exitCode = 1;
  } finally {
    try {
      await db.end();
    } catch (error) {
      console.error("Database shutdown failed:", error.message);
      process.exitCode = 1;
    }
  }
}

verifyFacultyTable();