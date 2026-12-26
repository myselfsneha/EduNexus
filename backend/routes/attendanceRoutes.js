
const express = require("express");

const router = express.Router();

const {
  markAttendance,
  getAttendance,
  getMyAttendance,
} = require("../controllers/attendanceController");

const authMiddleware = require("../middleware/authMiddleware");
const adminMiddleware = require("../middleware/adminMiddleware");

/* All attendance routes require authentication */
router.use(authMiddleware);

/* Student — Own Attendance Only */
router.get("/me", getMyAttendance);

/* Attendance Management — Admin Only */
router.post("/", adminMiddleware, markAttendance);
router.get("/", adminMiddleware, getAttendance);

module.exports = router;