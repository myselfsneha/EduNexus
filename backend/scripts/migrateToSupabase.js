
require("dotenv").config();

const mysql = require("mysql2/promise");
const { Pool, types } = require("pg");
const fs = require("fs");
const path = require("path");
const { isDeepStrictEqual } = require("util");
const crypto = require("crypto");

// --------------------------------------------------
// POSTGRESQL TYPE PARSERS
// --------------------------------------------------

types.setTypeParser(1082, (value) => value);
types.setTypeParser(1083, (value) => value);
types.setTypeParser(1114, (value) => value);
types.setTypeParser(1184, (value) => value);
types.setTypeParser(1700, (value) => value);

// --------------------------------------------------
// CONFIGURATION
// --------------------------------------------------

const VERIFY_ONLY = process.argv.includes("--verify-only");

const requiredEnv = [
  "DB_HOST",
  "DB_PORT",
  "DB_USER",
  "DB_PASSWORD",
  "DB_NAME",
  "DATABASE_URL",
];

const missingEnv = requiredEnv.filter(
  (key) => !process.env[key]
);

if (missingEnv.length) {
  throw new Error(
    `Missing environment variables: ${missingEnv.join(", ")}`
  );
}

const configPath = path.join(__dirname, "..", "config");

function readCertificate(fileName, label) {
  const certificatePath = path.join(configPath, fileName);

  if (!fs.existsSync(certificatePath)) {
    throw new Error(`${label} CA certificate not found.`);
  }

  const certificate = fs.readFileSync(certificatePath, "utf8");

  if (!certificate.includes("-----BEGIN CERTIFICATE-----")) {
    throw new Error(`${label} CA certificate is invalid.`);
  }

  return certificate;
}

const aivenCa = readCertificate("aiven-ca.pem", "Aiven");
const supabaseCa = readCertificate("supabase-ca.crt", "Supabase");

// --------------------------------------------------
// DATABASE CONNECTIONS
// --------------------------------------------------

const mysqlPool = mysql.createPool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  ssl: {
    ca: aivenCa,
    rejectUnauthorized: true,
  },
  waitForConnections: true,
  connectionLimit: 3,
  queueLimit: 0,
  dateStrings: true,
});

const pgPool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: {
    ca: supabaseCa,
    rejectUnauthorized: true,
  },
  max: 3,
  connectionTimeoutMillis: 10000,
});

// --------------------------------------------------
// IDENTIFIER HELPERS
// --------------------------------------------------

function quoteIdent(value) {
  return `"${String(value).replace(/"/g, '""')}"`;
}

function quoteMySQLIdent(value) {
  return `\`${String(value).replace(/`/g, "``")}\``;
}

// --------------------------------------------------
// SOURCE DATABASE METADATA
// --------------------------------------------------

async function getTableNames() {
  const [rows] = await mysqlPool.query(`
    SELECT TABLE_NAME
    FROM information_schema.TABLES
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_TYPE = 'BASE TABLE'
    ORDER BY TABLE_NAME
  `);

  return rows.map((row) => row.TABLE_NAME);
}

async function getColumns(tableName) {
  const [rows] = await mysqlPool.query(
    `
      SELECT
        COLUMN_NAME,
        DATA_TYPE,
        COLUMN_TYPE,
        IS_NULLABLE,
        COLUMN_DEFAULT,
        EXTRA,
        CHARACTER_MAXIMUM_LENGTH,
        NUMERIC_PRECISION,
        NUMERIC_SCALE,
        ORDINAL_POSITION
      FROM information_schema.COLUMNS
      WHERE TABLE_SCHEMA = DATABASE()
        AND TABLE_NAME = ?
      ORDER BY ORDINAL_POSITION
    `,
    [tableName]
  );

  return rows;
}

// --------------------------------------------------
// PRIMARY KEY METADATA
// --------------------------------------------------

async function getPrimaryKey(tableName) {
  const [rows] = await mysqlPool.query(
    `
      SELECT COLUMN_NAME
      FROM information_schema.KEY_COLUMN_USAGE
      WHERE TABLE_SCHEMA = DATABASE()
        AND TABLE_NAME = ?
        AND CONSTRAINT_NAME = 'PRIMARY'
      ORDER BY ORDINAL_POSITION
    `,
    [tableName]
  );

  return rows.map((row) => row.COLUMN_NAME);
}

// --------------------------------------------------
// INDEX METADATA
// --------------------------------------------------

async function getIndexes(tableName) {
  const [rows] = await mysqlPool.query(
    `SHOW INDEX FROM ${quoteMySQLIdent(tableName)}`
  );

  const grouped = new Map();

  for (const row of rows) {
    if (row.Key_name === "PRIMARY") continue;

    if (!grouped.has(row.Key_name)) {
      grouped.set(row.Key_name, {
        name: row.Key_name,
        unique: Number(row.Non_unique) === 0,
        columns: [],
        hasPrefix: false,
      });
    }

    const index = grouped.get(row.Key_name);

    if (row.Sub_part !== null) {
      index.hasPrefix = true;
    }

    index.columns.push({
      sequence: Number(row.Seq_in_index),
      name: row.Column_name,
    });
  }

  return [...grouped.values()].map((index) => ({
    ...index,
    columns: index.columns
      .sort((a, b) => a.sequence - b.sequence)
      .map((item) => item.name),
  }));
}

// --------------------------------------------------
// FOREIGN KEY METADATA
// --------------------------------------------------

async function getForeignKeys() {
  const [rows] = await mysqlPool.query(`
    SELECT
      kcu.TABLE_NAME,
      kcu.CONSTRAINT_NAME,
      kcu.COLUMN_NAME,
      kcu.REFERENCED_TABLE_NAME,
      kcu.REFERENCED_COLUMN_NAME,
      kcu.ORDINAL_POSITION,
      rc.UPDATE_RULE,
      rc.DELETE_RULE
    FROM information_schema.KEY_COLUMN_USAGE kcu
    JOIN information_schema.REFERENTIAL_CONSTRAINTS rc
      ON rc.CONSTRAINT_SCHEMA = kcu.CONSTRAINT_SCHEMA
     AND rc.CONSTRAINT_NAME = kcu.CONSTRAINT_NAME
     AND rc.TABLE_NAME = kcu.TABLE_NAME
    WHERE kcu.CONSTRAINT_SCHEMA = DATABASE()
      AND kcu.REFERENCED_TABLE_NAME IS NOT NULL
    ORDER BY
      kcu.TABLE_NAME,
      kcu.CONSTRAINT_NAME,
      kcu.ORDINAL_POSITION
  `);

  const grouped = new Map();

  for (const row of rows) {
    const key = `${row.TABLE_NAME}.${row.CONSTRAINT_NAME}`;

    if (!grouped.has(key)) {
      grouped.set(key, {
        table: row.TABLE_NAME,
        name: row.CONSTRAINT_NAME,
        referencedTable: row.REFERENCED_TABLE_NAME,
        updateRule: row.UPDATE_RULE,
        deleteRule: row.DELETE_RULE,
        columns: [],
        referencedColumns: [],
      });
    }

    const fk = grouped.get(key);

    fk.columns.push(row.COLUMN_NAME);
    fk.referencedColumns.push(row.REFERENCED_COLUMN_NAME);
  }

  return [...grouped.values()];
}

function mapRule(rule) {
  const normalized = String(rule).toUpperCase();

  const allowed = [
    "CASCADE",
    "RESTRICT",
    "SET NULL",
    "SET DEFAULT",
    "NO ACTION",
  ];

  return allowed.includes(normalized)
    ? normalized
    : "NO ACTION";
}

// --------------------------------------------------
// MYSQL → POSTGRESQL TYPE MAPPING
// --------------------------------------------------

function mapMySQLType(column) {
  const type = String(column.DATA_TYPE).toLowerCase();
  const columnType = String(column.COLUMN_TYPE).toLowerCase();
  const unsigned = columnType.includes("unsigned");

  if (type === "enum" || type === "set") return "TEXT";

  if (type === "tinyint") return "SMALLINT";
  if (type === "smallint") return unsigned ? "INTEGER" : "SMALLINT";
  if (type === "mediumint") return "INTEGER";

  if (type === "int" || type === "integer") {
    return unsigned ? "BIGINT" : "INTEGER";
  }

  if (type === "bigint") {
    return unsigned ? "NUMERIC(20,0)" : "BIGINT";
  }

  if (type === "decimal" || type === "numeric") {
    const precision = Number(column.NUMERIC_PRECISION) || 10;
    const scale = Number(column.NUMERIC_SCALE) || 0;

    return `NUMERIC(${precision},${scale})`;
  }

  if (type === "float") return "REAL";

  if (type === "double" || type === "real") {
    return "DOUBLE PRECISION";
  }

  if (type === "varchar") {
    return `VARCHAR(${Number(column.CHARACTER_MAXIMUM_LENGTH)})`;
  }

  if (type === "char") {
    return `CHAR(${Number(column.CHARACTER_MAXIMUM_LENGTH)})`;
  }

  if (type === "date") return "DATE";
  if (type === "time") return "TIME";
  if (type === "year") return "SMALLINT";

  if (type === "datetime" || type === "timestamp") {
    return "TIMESTAMP WITHOUT TIME ZONE";
  }

  if (type === "json") return "JSONB";

  if (
    ["tinytext", "text", "mediumtext", "longtext"].includes(type)
  ) {
    return "TEXT";
  }

  if (
    [
      "tinyblob",
      "blob",
      "mediumblob",
      "longblob",
      "binary",
      "varbinary",
    ].includes(type)
  ) {
    return "BYTEA";
  }

  throw new Error(
    `Unsupported MySQL type ${column.COLUMN_TYPE} in ${column.COLUMN_NAME}`
  );
}

// --------------------------------------------------
// DEFAULT VALUE MAPPING
// --------------------------------------------------

function renderDefault(column) {
  const value = column.COLUMN_DEFAULT;

  if (value === null || value === undefined) return "";

  if (/^current_timestamp(?:\(\d+\))?$/i.test(String(value))) {
    return " DEFAULT CURRENT_TIMESTAMP";
  }

  if (/^-?\d+(?:\.\d+)?$/.test(String(value))) {
    return ` DEFAULT ${value}`;
  }

  if (String(value).toUpperCase() === "CURRENT_DATE") {
    return " DEFAULT CURRENT_DATE";
  }

  return ` DEFAULT '${String(value).replace(/'/g, "''")}'`;
}

function parseEnumValues(columnType) {
  const match = columnType.match(/^enum\((.*)\)$/i);

  if (!match) return [];

  const values = [];
  const regex = /'((?:\\.|[^'])*)'/g;
  let item;

  while ((item = regex.exec(match[1])) !== null) {
    values.push(
      item[1].replace(/\\'/g, "'").replace(/\\\\/g, "\\")
    );
  }

  return values;
}

// --------------------------------------------------
// TABLE CREATION
// --------------------------------------------------

async function createTable(client, tableName, columns) {
  const primaryKey = await getPrimaryKey(tableName);
  const definitions = [];

  for (const column of columns) {
    const name = quoteIdent(column.COLUMN_NAME);
    const type = mapMySQLType(column);

    const autoIncrement = String(column.EXTRA)
      .toLowerCase()
      .includes("auto_increment");

    let definition = `${name} ${type}`;

    if (autoIncrement) {
      if (type === "NUMERIC(20,0)") {
        throw new Error(
          `Unsupported unsigned BIGINT identity: ${tableName}.${column.COLUMN_NAME}`
        );
      }

      definition += " GENERATED BY DEFAULT AS IDENTITY";
    } else {
      definition += renderDefault(column);
    }

    if (column.IS_NULLABLE === "NO") {
      definition += " NOT NULL";
    }

    if (String(column.COLUMN_TYPE).toLowerCase().startsWith("enum(")) {
      const values = parseEnumValues(column.COLUMN_TYPE);

      if (values.length) {
        const allowed = values
          .map((value) => `'${value.replace(/'/g, "''")}'`)
          .join(", ");

        definition += ` CHECK (${name} IN (${allowed}))`;
      }
    }

    definitions.push(definition);
  }

  if (primaryKey.length) {
    definitions.push(
      `PRIMARY KEY (${primaryKey.map(quoteIdent).join(", ")})`
    );
  }

  await client.query(
    `CREATE TABLE public.${quoteIdent(tableName)}
     (${definitions.join(", ")})`
  );
}

// --------------------------------------------------
// DATA COPYING
// --------------------------------------------------

async function copyTableData(client, tableName, columns) {
  const [rows] = await mysqlPool.query(
    `SELECT * FROM ${quoteMySQLIdent(tableName)}`
  );

  if (!rows.length) return 0;

  const columnNames = columns.map(
    (column) => column.COLUMN_NAME
  );

  const quotedColumns = columnNames.map(quoteIdent).join(", ");
  const batchSize = 250;

  for (let start = 0; start < rows.length; start += batchSize) {
    const batch = rows.slice(start, start + batchSize);
    const values = [];
    const placeholders = [];

    for (const row of batch) {
      const rowPlaceholders = [];

      for (const columnName of columnNames) {
        values.push(row[columnName]);
        rowPlaceholders.push(`$${values.length}`);
      }

      placeholders.push(`(${rowPlaceholders.join(", ")})`);
    }

    await client.query(
      `INSERT INTO public.${quoteIdent(tableName)}
       (${quotedColumns})
       VALUES ${placeholders.join(", ")}`,
      values
    );
  }

  return rows.length;
}

// --------------------------------------------------
// INDEX CREATION
// --------------------------------------------------

async function createIndexes(client, tableName) {
  const indexes = await getIndexes(tableName);

  for (const index of indexes) {
    if (index.hasPrefix) {
      console.warn(
        `Skipping prefix index ${index.name} on ${tableName}.`
      );
      continue;
    }

    const indexName = `${tableName}_${index.name}`.slice(0, 60);
    const unique = index.unique ? "UNIQUE " : "";
    const columns = index.columns.map(quoteIdent).join(", ");

    await client.query(
      `CREATE ${unique}INDEX ${quoteIdent(indexName)}
       ON public.${quoteIdent(tableName)} (${columns})`
    );
  }
}

// --------------------------------------------------
// FOREIGN KEY CREATION
// --------------------------------------------------

async function createForeignKeys(client, foreignKeys) {
  for (const fk of foreignKeys) {
    const columns = fk.columns.map(quoteIdent).join(", ");
    const referencedColumns = fk.referencedColumns
      .map(quoteIdent)
      .join(", ");

    const name = `${fk.table}_${fk.name}`.slice(0, 60);

    await client.query(
      `ALTER TABLE public.${quoteIdent(fk.table)}
       ADD CONSTRAINT ${quoteIdent(name)}
       FOREIGN KEY (${columns})
       REFERENCES public.${quoteIdent(fk.referencedTable)}
       (${referencedColumns})
       ON UPDATE ${mapRule(fk.updateRule)}
       ON DELETE ${mapRule(fk.deleteRule)}`
    );
  }
}

// --------------------------------------------------
// UPDATED_AT TRIGGERS
// --------------------------------------------------

async function createUpdatedAtTriggers(client, allColumns) {
  const targets = [];

  for (const [tableName, columns] of allColumns.entries()) {
    for (const column of columns) {
      if (/on update current_timestamp/i.test(String(column.EXTRA))) {
        if (column.COLUMN_NAME !== "updated_at") {
          throw new Error(
            `Unsupported automatic timestamp column: ${tableName}.${column.COLUMN_NAME}`
          );
        }

        targets.push(tableName);
      }
    }
  }

  if (!targets.length) return;

  await client.query(`
    CREATE OR REPLACE FUNCTION public.edunexus_update_timestamp()
    RETURNS TRIGGER AS $$
    BEGIN
      NEW.updated_at = CURRENT_TIMESTAMP;
      RETURN NEW;
    END;
    $$ LANGUAGE plpgsql
  `);

  for (const tableName of targets) {
    await client.query(
      `CREATE TRIGGER ${quoteIdent(`${tableName}_updated_at_trigger`)}
       BEFORE UPDATE ON public.${quoteIdent(tableName)}
       FOR EACH ROW
       EXECUTE FUNCTION public.edunexus_update_timestamp()`
    );
  }
}

// --------------------------------------------------
// IDENTITY SEQUENCE RESET
// --------------------------------------------------

async function resetIdentitySequences(client, allColumns) {
  for (const [tableName, columns] of allColumns.entries()) {
    for (const column of columns) {
      if (!String(column.EXTRA).toLowerCase().includes("auto_increment")) {
        continue;
      }

      const result = await client.query(
        `SELECT pg_get_serial_sequence($1, $2) AS sequence_name`,
        [`public.${tableName}`, column.COLUMN_NAME]
      );

      const sequence = result.rows[0].sequence_name;

      if (!sequence) continue;

      await client.query(
        `SELECT setval(
          $1,
          COALESCE(
            (SELECT MAX(${quoteIdent(column.COLUMN_NAME)})
             FROM public.${quoteIdent(tableName)}),
            1
          ),
          EXISTS (
            SELECT 1 FROM public.${quoteIdent(tableName)}
          )
        )`,
        [sequence]
      );
    }
  }
}

// --------------------------------------------------
// DATA NORMALIZATION
// --------------------------------------------------

function normalizeValue(value) {
  if (value === null || value === undefined) return null;

  if (value instanceof Date) {
    return value.toISOString();
  }

  if (Buffer.isBuffer(value)) {
    return {
      type: "binary",
      value: value.toString("base64"),
    };
  }

  if (typeof value === "bigint") {
    return value.toString();
  }

  if (Array.isArray(value)) {
    return value.map(normalizeValue);
  }

  if (typeof value === "object") {
    return Object.fromEntries(
      Object.keys(value)
        .sort()
        .map((key) => [key, normalizeValue(value[key])])
    );
  }

  return value;
}

function hashRow(row, columns) {
  const normalized = {};

  for (const column of columns) {
    normalized[column] = normalizeValue(row[column]);
  }

  return crypto
    .createHash("sha256")
    .update(JSON.stringify(normalized))
    .digest("hex");
}

// --------------------------------------------------
// DATA VERIFICATION
// --------------------------------------------------

async function verifyTableData(client, tableName, columns) {
  const columnNames = columns.map(
    (column) => column.COLUMN_NAME
  );

  const [sourceRows] = await mysqlPool.query(
    `SELECT * FROM ${quoteMySQLIdent(tableName)}`
  );

  const destinationResult = await client.query(
    `SELECT * FROM public.${quoteIdent(tableName)}`
  );

  const destinationRows = destinationResult.rows;

  if (sourceRows.length !== destinationRows.length) {
    return {
      passed: false,
      reason: `Row count mismatch: MySQL=${sourceRows.length}, PostgreSQL=${destinationRows.length}`,
    };
  }

  const sourceHashes = sourceRows
    .map((row) => hashRow(row, columnNames))
    .sort();

  const destinationHashes = destinationRows
    .map((row) => hashRow(row, columnNames))
    .sort();

  if (!isDeepStrictEqual(sourceHashes, destinationHashes)) {
    return {
      passed: false,
      reason: "Row data mismatch detected.",
    };
  }

  return {
    passed: true,
    count: sourceRows.length,
  };
}

// --------------------------------------------------
// PRIMARY KEY VERIFICATION
// --------------------------------------------------

async function verifyPrimaryKey(client, tableName) {
  const sourcePrimaryKey = await getPrimaryKey(tableName);

  const result = await client.query(
    `
      SELECT kcu.column_name
      FROM information_schema.table_constraints tc
      JOIN information_schema.key_column_usage kcu
        ON tc.constraint_catalog = kcu.constraint_catalog
       AND tc.constraint_schema = kcu.constraint_schema
       AND tc.constraint_name = kcu.constraint_name
       AND tc.table_name = kcu.table_name
      WHERE tc.table_schema = 'public'
        AND tc.table_name = $1
        AND tc.constraint_type = 'PRIMARY KEY'
      ORDER BY kcu.ordinal_position
    `,
    [tableName]
  );

  const destinationPrimaryKey = result.rows.map(
    (row) => row.column_name
  );

  return isDeepStrictEqual(
    sourcePrimaryKey,
    destinationPrimaryKey
  );
}

// --------------------------------------------------
// INDEX VERIFICATION
// --------------------------------------------------

async function verifyIndexes(client, tableName) {
  const sourceIndexes = await getIndexes(tableName);

  const result = await client.query(
    `
      SELECT
        index_info.indisunique AS is_unique,
        ARRAY_AGG(
          attribute.attname::text
          ORDER BY index_column.ordinality
        ) AS columns
      FROM pg_class table_class
      JOIN pg_namespace table_schema
        ON table_schema.oid = table_class.relnamespace
      JOIN pg_index index_info
        ON index_info.indrelid = table_class.oid
      CROSS JOIN LATERAL
        UNNEST(index_info.indkey)
        WITH ORDINALITY AS index_column(attnum, ordinality)
      JOIN pg_attribute attribute
        ON attribute.attrelid = table_class.oid
       AND attribute.attnum = index_column.attnum
      WHERE table_schema.nspname = 'public'
        AND table_class.relname = $1
        AND index_column.ordinality <= index_info.indnkeyatts
      GROUP BY index_info.indisunique, index_info.indexrelid
    `,
    [tableName]
  );

  const missing = [];

  for (const source of sourceIndexes) {
    if (source.hasPrefix) continue;

    const found = result.rows.some(
      (destination) =>
        destination.is_unique === source.unique &&
        isDeepStrictEqual(destination.columns, source.columns)
    );

    if (!found) {
      missing.push(source.name);
    }
  }

  return {
    passed: missing.length === 0,
    missing,
  };
}

// --------------------------------------------------
// FOREIGN KEY VERIFICATION
// FIXED: RETURN JSON ARRAYS, NOT POSTGRES ARRAY STRINGS
// --------------------------------------------------

async function verifyForeignKeys(client, sourceForeignKeys) {
  const result = await client.query(`
    SELECT
      constraint_info.conname AS constraint_name,
      source_table.relname AS table_name,
      target_table.relname AS referenced_table,

      to_json(ARRAY(
        SELECT attribute.attname
        FROM UNNEST(constraint_info.conkey)
          WITH ORDINALITY AS key_column(attnum, ordinality)
        JOIN pg_attribute attribute
          ON attribute.attrelid = constraint_info.conrelid
         AND attribute.attnum = key_column.attnum
        ORDER BY key_column.ordinality
      )) AS columns,

      to_json(ARRAY(
        SELECT attribute.attname
        FROM UNNEST(constraint_info.confkey)
          WITH ORDINALITY AS key_column(attnum, ordinality)
        JOIN pg_attribute attribute
          ON attribute.attrelid = constraint_info.confrelid
         AND attribute.attnum = key_column.attnum
        ORDER BY key_column.ordinality
      )) AS referenced_columns,

      constraint_info.confupdtype AS update_rule,
      constraint_info.confdeltype AS delete_rule

    FROM pg_constraint constraint_info

    JOIN pg_class source_table
      ON source_table.oid = constraint_info.conrelid

    JOIN pg_class target_table
      ON target_table.oid = constraint_info.confrelid

    JOIN pg_namespace source_schema
      ON source_schema.oid = source_table.relnamespace

    WHERE constraint_info.contype = 'f'
      AND source_schema.nspname = 'public'
  `);

  const actionMap = {
    a: "NO ACTION",
    r: "RESTRICT",
    c: "CASCADE",
    n: "SET NULL",
    d: "SET DEFAULT",
  };

  const destination = result.rows;
  const missing = [];

  for (const fk of sourceForeignKeys) {
    const matches = destination.filter(
      (item) =>
        item.table_name === fk.table &&
        item.referenced_table === fk.referencedTable
    );

    console.log(
      `\nChecking foreign key: ${fk.table}.${fk.name}`
    );

    console.log("MySQL:", {
      columns: fk.columns,
      referencedTable: fk.referencedTable,
      referencedColumns: fk.referencedColumns,
      updateRule: fk.updateRule,
      deleteRule: fk.deleteRule,
    });

    console.log("PostgreSQL:", matches.map((item) => ({
      constraint: item.constraint_name,
      columns: item.columns,
      referencedTable: item.referenced_table,
      referencedColumns: item.referenced_columns,
      updateRule: actionMap[item.update_rule],
      deleteRule: actionMap[item.delete_rule],
    })));

    const found = matches.some((item) =>
      Array.isArray(item.columns) &&
      Array.isArray(item.referenced_columns) &&
      JSON.stringify(item.columns) === JSON.stringify(fk.columns) &&
      JSON.stringify(item.referenced_columns) ===
        JSON.stringify(fk.referencedColumns) &&
      actionMap[item.update_rule] ===
        String(fk.updateRule).toUpperCase() &&
      actionMap[item.delete_rule] ===
        String(fk.deleteRule).toUpperCase()
    );

    if (!found) {
      missing.push(`${fk.table}.${fk.name}`);
    } else {
      console.log("✓ Foreign key structure and rules match.");
    }
  }

  return {
    passed: missing.length === 0,
    missing,
  };
}

// --------------------------------------------------
// READ-ONLY VERIFICATION MODE
// --------------------------------------------------

async function verifyMigration(
  client,
  tables,
  allColumns,
  foreignKeys
) {
  console.log("\nEduNexus database verification");
  console.log("--------------------------------");
  console.log("Mode: READ-ONLY");
  console.log("No database writes will be performed.\n");

  const destinationTables = await client.query(`
    SELECT table_name
    FROM information_schema.tables
    WHERE table_schema = 'public'
      AND table_type = 'BASE TABLE'
  `);

  const destinationNames = new Set(
    destinationTables.rows.map((row) => row.table_name)
  );

  const missingTables = tables.filter(
    (table) => !destinationNames.has(table)
  );

  if (missingTables.length) {
    throw new Error(
      `Missing destination tables: ${missingTables.join(", ")}`
    );
  }

  let totalRows = 0;
  let failedChecks = 0;

  for (const table of tables) {
    const data = await verifyTableData(
      client,
      table,
      allColumns.get(table)
    );

    const primaryKey = await verifyPrimaryKey(
      client,
      table
    );

    const indexes = await verifyIndexes(
      client,
      table
    );

    if (data.passed) {
      totalRows += data.count;
      console.log(
        `✓ ${table}: ${data.count} rows, data verified`
      );
    } else {
      failedChecks++;
      console.error(`✗ ${table}: ${data.reason}`);
    }

    if (primaryKey) {
      console.log(`  ✓ ${table}: primary key verified`);
    } else {
      failedChecks++;
      console.error(`  ✗ ${table}: primary key mismatch`);
    }

    if (indexes.passed) {
      console.log(`  ✓ ${table}: indexes verified`);
    } else {
      failedChecks++;
      console.error(
        `  ✗ ${table}: missing indexes: ${indexes.missing.join(", ")}`
      );
    }
  }

  const fkResult = await verifyForeignKeys(
    client,
    foreignKeys
  );

  if (fkResult.passed) {
    console.log(
      `\n✓ Foreign keys verified: ${foreignKeys.length}`
    );
  } else {
    failedChecks++;

    console.error(
      `\n✗ Missing or mismatched foreign keys: ${fkResult.missing.join(", ")}`
    );
  }

  console.log("\nVerification summary");
  console.log(`Tables checked: ${tables.length}`);
  console.log(`Rows verified: ${totalRows}`);
  console.log(`Failed checks: ${failedChecks}`);

  if (failedChecks > 0) {
    throw new Error("Database verification did not pass.");
  }

  console.log("\n✓ All verification checks passed.");
  console.log("✓ Verification did not modify either database.");
}

// --------------------------------------------------
// MAIN
// --------------------------------------------------

async function main() {
  let client;
  let transactionStarted = false;

  try {
    console.log(
      VERIFY_ONLY
        ? "\nEduNexus MySQL → Supabase verification"
        : "\nEduNexus MySQL → Supabase migration"
    );

    await mysqlPool.query("SELECT 1");
    console.log("✓ Connected to source MySQL.");

    client = await pgPool.connect();

    await client.query("SELECT 1");
    console.log("✓ Connected to destination Supabase PostgreSQL.");

    const tables = await getTableNames();

    if (!tables.length) {
      throw new Error("No source MySQL tables found.");
    }

    console.log(`✓ Found ${tables.length} source tables.`);

    const allColumns = new Map();

    for (const table of tables) {
      allColumns.set(table, await getColumns(table));
    }

    const foreignKeys = await getForeignKeys();

    if (VERIFY_ONLY) {
      await verifyMigration(
        client,
        tables,
        allColumns,
        foreignKeys
      );

      return;
    }

    // Never overwrite existing destination tables.
    const existing = await client.query(`
      SELECT table_name
      FROM information_schema.tables
      WHERE table_schema = 'public'
        AND table_type = 'BASE TABLE'
    `);

    const existingNames = new Set(
      existing.rows.map((row) => row.table_name)
    );

    const conflicts = tables.filter(
      (table) => existingNames.has(table)
    );

    if (conflicts.length) {
      throw new Error(
        `Destination already contains tables: ${conflicts.join(", ")}. Migration refused.`
      );
    }

    await client.query("BEGIN");
    transactionStarted = true;

    for (const table of tables) {
      await createTable(
        client,
        table,
        allColumns.get(table)
      );

      console.log(`✓ Created table: ${table}`);
    }

    const report = [];

    for (const table of tables) {
      const sourceCount = await copyTableData(
        client,
        table,
        allColumns.get(table)
      );

      const destinationResult = await client.query(
        `SELECT COUNT(*)::BIGINT AS count
         FROM public.${quoteIdent(table)}`
      );

      const destinationCount = Number(
        destinationResult.rows[0].count
      );

      if (sourceCount !== destinationCount) {
        throw new Error(
          `Row count mismatch in ${table}: MySQL=${sourceCount}, PostgreSQL=${destinationCount}`
        );
      }

      report.push({
        table,
        source: sourceCount,
        destination: destinationCount,
      });

      console.log(`✓ Copied ${table}: ${sourceCount} rows`);
    }

    for (const table of tables) {
      await createIndexes(client, table);
    }

    await createForeignKeys(client, foreignKeys);

    await createUpdatedAtTriggers(
      client,
      allColumns
    );

    await resetIdentitySequences(
      client,
      allColumns
    );

    await client.query("COMMIT");
    transactionStarted = false;

    const totalRows = report.reduce(
      (total, item) => total + item.source,
      0
    );

    console.log("\nMigration transaction committed.");
    console.log(`Tables migrated: ${tables.length}`);
    console.log(`Rows migrated: ${totalRows}`);
    console.log(`Foreign keys migrated: ${foreignKeys.length}`);

    console.log("\nMigration report:");

    for (const item of report) {
      console.log(
        `${item.table}: MySQL ${item.source} | PostgreSQL ${item.destination}`
      );
    }

    console.log("\n✓ Migration completed successfully.");
    console.log("Aiven MySQL has not been modified.");
  } catch (error) {
    if (client && transactionStarted) {
      await client.query("ROLLBACK").catch(() => {});
      console.error("\nMigration transaction rolled back.");
    }

    console.error("\n✗ Operation failed:", error.message);
    process.exitCode = 1;
  } finally {
    if (client) {
      client.release();
    }

    await Promise.allSettled([
      mysqlPool.end(),
      pgPool.end(),
    ]);
  }
}

main();