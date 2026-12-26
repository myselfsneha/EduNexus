
const express = require("express");

const router = express.Router();

const {
  getStudents,
  addStudent,
  deleteStudent,
  updateStudent,
} = require("../controllers/studentController");

const authMiddleware = require("../middleware/authMiddleware");
const adminMiddleware = require("../middleware/adminMiddleware");

/* All student management routes require authentication */
router.use(authMiddleware);

/* Student Records — Admin Only */
router.get("/", adminMiddleware, getStudents);
router.post("/", adminMiddleware, addStudent);
router.put("/:id", adminMiddleware, updateStudent);
router.delete("/:id", adminMiddleware, deleteStudent);

module.exports = router;