
const express = require("express");

const router = express.Router();

const {
  getOptions,
  getTimetables,
  addTimetable,
  updateTimetable,
  deleteTimetable,
  addSubject,
  addClassroom,
} = require("../controllers/timetableController");

/*
 * Authentication and admin authorization
 * are applied centrally in server.js.
 */

/* Timetable Options */
router.get("/options", getOptions);

/* Timetable Management */
router.get("/", getTimetables);
router.post("/", addTimetable);
router.put("/:id", updateTimetable);
router.delete("/:id", deleteTimetable);

/* Academic Resource Management */
router.post("/subjects", addSubject);
router.post("/classrooms", addClassroom);

module.exports = router;