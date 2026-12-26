
require("dotenv").config();

const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { pool: db } = require("../config/supabase");

const backupDirectory = path.resolve(__dirname, "../backups");

function quoteIdentifier(identifier) {
  return `"${identifier.replace(/"/g, '""')}"`;
}

async function createBackup() {
  const timestamp = new Date()
    .toISOString()
    .replace(/[:.]/g, "-");

  const backupPath = path.join(
    backupDirectory,
    `edunexus-supabase-${timestamp}.json`
  );

  const temporaryPath = `${backupPath}.tmp`;

  let client;
  let transactionStarted = false;

  try {
    fs.mkdirSync(backupDirectory, { recursive: true });

    console.log("Starting EduNexus Supabase backup...");
    console.log("Backup mode: Consistent read-only snapshot");

    client = await db.connect();

    // All database reads use the same consistent snapshot.
    await client.query(
      "BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY"
    );

    transactionStarted = true;

    const connection = await client.query(`
      SELECT
        current_database() AS database,
        NOW() AS created_at,
        current_user AS database_user,
        current_setting('server_version') AS postgres_version
    `);

    const tablesResult = await client.query(`
      SELECT table_name
      FROM information_schema.tables
      WHERE table_schema = 'public'
        AND table_type = 'BASE TABLE'
      ORDER BY table_name
    `);

    const tables = [];

    for (const table of tablesResult.rows) {
      const tableName = table.table_name;
      const quotedTable = quoteIdentifier(tableName);

      console.log("Backing up:", tableName);

      const columnsResult = await client.query(
        `
          SELECT
            column_name,
            ordinal_position,
            data_type,
            udt_name,
            is_nullable,
            column_default,
            is_identity,
            identity_generation
          FROM information_schema.columns
          WHERE table_schema = 'public'
            AND table_name = $1
          ORDER BY ordinal_position
        `,
        [tableName]
      );

      const constraintsResult = await client.query(
        `
          SELECT
            con.conname AS name,
            con.contype AS type,
            pg_get_constraintdef(con.oid) AS definition
          FROM pg_constraint con
          JOIN pg_class cls ON cls.oid = con.conrelid
          JOIN pg_namespace ns ON ns.oid = cls.relnamespace
          WHERE ns.nspname = 'public'
            AND cls.relname = $1
          ORDER BY con.conname
        `,
        [tableName]
      );

      const indexesResult = await client.query(
        `
          SELECT indexname, indexdef
          FROM pg_indexes
          WHERE schemaname = 'public'
            AND tablename = $1
          ORDER BY indexname
        `,
        [tableName]
      );

      const dataResult = await client.query(
        `SELECT * FROM public.${quotedTable}`
      );

      tables.push({
        name: tableName,
        columns: columnsResult.rows,
        constraints: constraintsResult.rows,
        indexes: indexesResult.rows,
        rowCount: dataResult.rows.length,
        data: dataResult.rows,
      });
    }

    const backup = {
      application: "EduNexus",
      backupType: "PostgreSQL logical JSON snapshot",
      formatVersion: 2,
      consistency: "REPEATABLE READ",
      database: connection.rows[0].database,
      databaseUser: connection.rows[0].database_user,
      postgresVersion: connection.rows[0].postgres_version,
      createdAt: connection.rows[0].created_at,
      schema: "public",
      tableCount: tables.length,
      totalRows: tables.reduce(
        (total, table) => total + table.rowCount,
        0
      ),
      tables,
    };

    // Validate the in-memory snapshot before writing it.
    const tableNames = new Set();

    for (const table of backup.tables) {
      if (tableNames.has(table.name)) {
        throw new Error(`Duplicate table in backup: ${table.name}`);
      }

      tableNames.add(table.name);

      if (
        !Array.isArray(table.columns) ||
        !Array.isArray(table.constraints) ||
        !Array.isArray(table.indexes) ||
        !Array.isArray(table.data) ||
        table.data.length !== table.rowCount
      ) {
        throw new Error(`Backup validation failed: ${table.name}`);
      }
    }

    const serializedBackup = JSON.stringify(backup, null, 2);

    fs.writeFileSync(
      temporaryPath,
      serializedBackup,
      "utf8"
    );

    // Validate the actual file written to disk.
    const verification = JSON.parse(
      fs.readFileSync(temporaryPath, "utf8")
    );

    if (
      verification.application !== "EduNexus" ||
      verification.formatVersion !== 2 ||
      verification.tableCount !== tables.length ||
      verification.tables.length !== tables.length
    ) {
      throw new Error("Backup file validation failed.");
    }

    const verifiedRows = verification.tables.reduce(
      (total, table) => total + table.data.length,
      0
    );

    if (verifiedRows !== verification.totalRows) {
      throw new Error("Backup record count validation failed.");
    }

    // Finish the consistent database snapshot.
    await client.query("COMMIT");
    transactionStarted = false;

    // Only publish the backup after successful validation.
    fs.renameSync(temporaryPath, backupPath);

    const stats = fs.statSync(backupPath);
    const checksum = crypto
      .createHash("sha256")
      .update(fs.readFileSync(backupPath))
      .digest("hex");

    fs.writeFileSync(
      `${backupPath}.sha256`,
      `${checksum}  ${path.basename(backupPath)}\n`,
      "utf8"
    );

    console.log("\nEduNexus backup completed successfully.");
    console.log("-----------------------------------------");
    console.log("Database:", verification.database);
    console.log("PostgreSQL:", verification.postgresVersion);
    console.log("Consistency:", verification.consistency);
    console.log("Tables:", verification.tableCount);
    console.log("Records:", verification.totalRows);
    console.log("File size:", stats.size, "bytes");
    console.log("SHA-256:", checksum);
    console.log("Backup:", backupPath);
    console.log("Checksum:", `${backupPath}.sha256`);
    console.log("Backup validation: PASSED");
  } catch (error) {
    console.error("\nSupabase backup failed:", error.message);

    if (transactionStarted && client) {
      try {
        await client.query("ROLLBACK");
      } catch (rollbackError) {
        console.error(
          "Backup transaction rollback failed:",
          rollbackError.message
        );
      }
    }

    for (const file of [temporaryPath]) {
      if (fs.existsSync(file)) {
        fs.unlinkSync(file);
      }
    }

    process.exitCode = 1;
  } finally {
    if (client) {
      client.release();
    }

    try {
      await db.end();
    } catch (error) {
      console.error("Database pool shutdown failed:", error.message);
      process.exitCode = 1;
    }
  }
}

createBackup();