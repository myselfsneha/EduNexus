
require("dotenv").config();

const express = require("express");
const cors = require("cors");

const {
  pool: db,
  testConnection,
} = require("./config/supabase");

const healthRoutes = require("./routes/healthRoutes");
const studentRoutes = require("./routes/studentRoutes");
const authRoutes = require("./routes/authRoutes");
const attendanceRoutes = require("./routes/attendanceRoutes");
const feeRoutes = require("./routes/feeRoutes");
const courseRoutes = require("./routes/courseRoutes");
const facultyRoutes = require("./routes/facultyRoutes");
const timetableRoutes = require("./routes/timetableRoutes");
const impactRoutes = require("./routes/impactRoutes");

const authMiddleware = require("./middleware/authMiddleware");
const adminMiddleware = require("./middleware/adminMiddleware");

const app = express();

app.disable("x-powered-by");

/* CORS Configuration */

const allowedOrigins = (
  process.env.CORS_ORIGINS ||
  [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:5174",
    "http://127.0.0.1:5174",
    "https://edu-nexus-lilac.vercel.app",
  ].join(",")
)
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

const corsOptions = {
  origin(origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) {
      return callback(null, true);
    }

    return callback(null, false);
  },

  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
};

/* Global Middleware */

app.use(cors(corsOptions));
app.use(express.json({ limit: "1mb" }));

/* Existing API Routes */

app.use("/health", healthRoutes);
app.use("/auth", authRoutes);
app.use("/students", studentRoutes);
app.use("/attendance", attendanceRoutes);
app.use("/fees", feeRoutes);
app.use("/courses", courseRoutes);

/* Admin-Only Routes */

app.use("/faculty", authMiddleware, adminMiddleware, facultyRoutes);
app.use("/timetables", authMiddleware, adminMiddleware, timetableRoutes);
app.use("/impact", impactRoutes);

/* Root Route */

app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "EduNexus API is running.",
  });
});

/* Authenticated Profile */

app.get("/profile", authMiddleware, (req, res) => {
  res.status(200).json({
    success: true,
    user: req.user,
  });
});

/* Admin Verification */

app.get("/admin", authMiddleware, adminMiddleware, (req, res) => {
  res.status(200).json({
    success: true,
    message: "Welcome Admin",
  });
});

/* Protected Database Connectivity Check */

app.get(
  "/test-db",
  authMiddleware,
  adminMiddleware,
  async (req, res, next) => {
    try {
      await db.query("SELECT 1");

      return res.status(200).json({
        success: true,
        message: "Database connection successful.",
      });
    } catch (error) {
      return next(error);
    }
  }
);

/* Not Found Handler */

app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "API endpoint not found.",
  });
});

/* Centralized Error Handler */

app.use((error, req, res, next) => {
  console.error("API ERROR:", error);

  if (res.headersSent) {
    return next(error);
  }

  const statusCode = Number(error.status || error.statusCode) || 500;

  const safeStatusCode =
    statusCode >= 400 && statusCode < 600 ? statusCode : 500;

  return res.status(safeStatusCode).json({
    success: false,
    message:
      safeStatusCode >= 500
        ? "An unexpected server error occurred."
        : error.message || "The request could not be processed.",
  });
});

/* Server Startup */

const PORT = Number(process.env.PORT) || 5000;

let server;
let isShuttingDown = false;

async function startServer() {
  try {
    await testConnection();

    server = await new Promise((resolve, reject) => {
      const instance = app.listen(PORT, () => {
        resolve(instance);
      });

      instance.once("error", reject);
    });

    console.log(`🚀 EduNexus API running on port ${PORT}`);
    console.log("✅ All server startup checks passed.");
  } catch (error) {
    console.error("❌ EduNexus startup failed:", error.message);

    if (server) {
      server.close();
    }

    try {
      await db.end();
    } catch (dbError) {
      console.error("Database cleanup failed:", dbError.message);
    }

    process.exitCode = 1;
  }
}

/* Graceful Shutdown */

async function shutdown(signal) {
  if (isShuttingDown) {
    return;
  }

  isShuttingDown = true;

  console.log(`\n${signal} received. Shutting down EduNexus...`);

  try {
    if (server) {
      await new Promise((resolve, reject) => {
        server.close((error) => {
          if (error) {
            reject(error);
          } else {
            resolve();
          }
        });
      });
    }

    await db.end();

    console.log("✅ EduNexus shutdown completed.");
  } catch (error) {
    console.error("❌ Shutdown error:", error.message);
    process.exitCode = 1;
  }
}

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));

startServer();

module.exports = app;