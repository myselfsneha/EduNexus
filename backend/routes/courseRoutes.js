
const express = require("express");

const router = express.Router();

const {
  addCourse,
  getCourses,
} = require("../controllers/courseController");

const authMiddleware = require("../middleware/authMiddleware");
const adminMiddleware = require("../middleware/adminMiddleware");

/* All course routes require authentication */
router.use(authMiddleware);

/* Browse Courses — Authenticated Users */
router.get("/", getCourses);

/* Course Management — Admin Only */
router.post("/", adminMiddleware, addCourse);

module.exports = router;