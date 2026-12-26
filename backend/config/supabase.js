
require("dotenv").config();

const { Pool } = require("pg");
const fs = require("fs");
const path = require("path");

const DATABASE_URL = process.env.DATABASE_URL;

if (!DATABASE_URL) {
  throw new Error("DATABASE_URL is missing from backend/.env");
}

let databaseUrl;

try {
  databaseUrl = new URL(DATABASE_URL);
} catch {
  throw new Error("DATABASE_URL is not a valid PostgreSQL connection URL.");
}

if (!["postgres:", "postgresql:"].includes(databaseUrl.protocol)) {
  throw new Error("DATABASE_URL must use PostgreSQL.");
}

const caPath = path.join(__dirname, "supabase-ca.crt");

if (!fs.existsSync(caPath)) {
  throw new Error(`Supabase CA certificate not found: ${caPath}`);
}

const caCertificate = fs.readFileSync(caPath, "utf8");

if (!caCertificate.includes("-----BEGIN CERTIFICATE-----")) {
  throw new Error("The Supabase CA file is not a valid PEM certificate.");
}

const pool = new Pool({
  connectionString: DATABASE_URL,
  ssl: {
    ca: caCertificate,
    rejectUnauthorized: true,
  },
  max: 10,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 10000,
  application_name: "EduNexus",
});

pool.on("error", (error) => {
  console.error("EduNexus database pool error:", error.message);
});

async function testConnection() {
  const client = await pool.connect();

  try {
    const result = await client.query(`
      SELECT
        NOW() AS connected_at,
        current_database() AS database,
        current_user AS database_user,
        version() AS postgres_version
    `);

    console.log("Supabase PostgreSQL connected successfully!");

    return result.rows[0];
  } finally {
    client.release();
  }
}

async function closeConnection() {
  await pool.end();
  console.log("EduNexus database pool closed.");
}

module.exports = {
  pool,
  testConnection,
  closeConnection,
};