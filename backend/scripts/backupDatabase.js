
require("dotenv").config();

const { spawn } = require("child_process");
const fs = require("fs");
const path = require("path");

const required = [
  "DB_HOST",
  "DB_PORT",
  "DB_USER",
  "DB_PASSWORD",
  "DB_NAME",
];

const missing = required.filter((key) => !process.env[key]);

if (missing.length > 0) {
  console.error("Missing MySQL settings:", missing.join(", "));
  process.exit(1);
}

const backupDirectory = path.resolve(__dirname, "../backups");

const timestamp = new Date()
  .toISOString()
  .replace(/[:.]/g, "-");

const finalPath = path.join(
  backupDirectory,
  `edunexus-aiven-mysql-${timestamp}.sql`
);

const temporaryPath = `${finalPath}.tmp`;

const dumpExecutable =
  process.env.MYSQLDUMP_PATH ||
  "C:\\Program Files\\MySQL\\MySQL Server 8.0\\bin\\mysqldump.exe";

async function main() {
  try {
    fs.mkdirSync(backupDirectory, { recursive: true });

    if (!fs.existsSync(dumpExecutable)) {
      throw new Error(
        `mysqldump.exe not found at: ${dumpExecutable}`
      );
    }

    const args = [
      `--host=${process.env.DB_HOST}`,
      `--port=${process.env.DB_PORT}`,
      `--user=${process.env.DB_USER}`,
      "--ssl-mode=REQUIRED",
      "--single-transaction",
      "--quick",
      "--routines",
      "--triggers",
      "--events",
      `--result-file=${temporaryPath}`,
      process.env.DB_NAME,
    ];

    console.log("EduNexus legacy MySQL backup");
    console.log("--------------------------------");
    console.log("Source:", process.env.DB_NAME);
    console.log("Host:", process.env.DB_HOST);
    console.log("Destination:", finalPath);
    console.log("Password will not be displayed.");

    const exitCode = await new Promise((resolve, reject) => {
      const child = spawn(dumpExecutable, args, {
        env: {
          ...process.env,
          MYSQL_PWD: process.env.DB_PASSWORD,
        },
        stdio: ["ignore", "ignore", "inherit"],
        windowsHide: true,
      });

      child.once("error", reject);
      child.once("close", resolve);
    });

    if (exitCode !== 0) {
      throw new Error(`mysqldump exited with code ${exitCode}`);
    }

    if (!fs.existsSync(temporaryPath)) {
      throw new Error("mysqldump did not create an output file.");
    }

    const stats = fs.statSync(temporaryPath);

    if (stats.size === 0) {
      throw new Error("Backup file is empty.");
    }

    const fileHandle = fs.openSync(temporaryPath, "r");

    try {
      const header = Buffer.alloc(512);
      const bytesRead = fs.readSync(fileHandle, header, 0, 512, 0);

      const content = header.toString("utf8", 0, bytesRead);

      if (!content.includes("MySQL") && !content.includes("mysqldump")) {
        throw new Error("Output does not look like a MySQL dump.");
      }
    } finally {
      fs.closeSync(fileHandle);
    }

    fs.renameSync(temporaryPath, finalPath);

    console.log("\nBackup completed successfully.");
    console.log("File size:", stats.size, "bytes");
    console.log("Backup:", finalPath);
    console.log("Note: This is a legacy Aiven MySQL backup.");
  } catch (error) {
    if (fs.existsSync(temporaryPath)) {
      fs.unlinkSync(temporaryPath);
    }

    console.error("\nMySQL backup failed:", error.message);
    process.exitCode = 1;
  }
}

main();