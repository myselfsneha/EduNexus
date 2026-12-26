
const { pool: db } = require("../config/supabase");

const validateStudent = (body = {}) => {
  const name =
    typeof body.name === "string" ? body.name.trim() : "";

  const email =
    typeof body.email === "string"
      ? body.email.trim().toLowerCase()
      : "";

  const course =
    typeof body.course === "string" ? body.course.trim() : "";

  const year = body.year;

  const phone =
    typeof body.phone === "string" ? body.phone.trim() : "";

  if (
    !name ||
    !email ||
    !course ||
    year === undefined ||
    year === null ||
    year === ""
  ) {
    return {
      valid: false,
      message: "Name, email, course and year are required.",
    };
  }

  if (name.length > 150 || course.length > 150) {
    return {
      valid: false,
      message: "Name or course exceeds the allowed length.",
    };
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return {
      valid: false,
      message: "Please provide a valid email address.",
    };
  }

  if (email.length > 255) {
    return {
      valid: false,
      message: "Email address is too long.",
    };
  }

  if (phone && phone.length > 20) {
    return {
      valid: false,
      message: "Phone number is too long.",
    };
  }

  return {
    valid: true,
    data: {
      name,
      email,
      course,
      year,
      phone: phone || null,
    },
  };
};

const validateId = (id) =>
  /^\d+$/.test(id) && Number(id) > 0;

/* GET ALL STUDENTS */

const getStudents = async (req, res) => {
  try {
    const result = await db.query(
      "SELECT * FROM students ORDER BY id DESC"
    );

    return res.status(200).json({
      success: true,
      count: result.rows.length,
      data: result.rows,
    });
  } catch (error) {
    console.error("GET STUDENTS ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve student records.",
    });
  }
};

/* ADD STUDENT */

const addStudent = async (req, res) => {
  try {
    const validation = validateStudent(req.body);

    if (!validation.valid) {
      return res.status(400).json({
        success: false,
        message: validation.message,
      });
    }

    const { name, email, course, year, phone } = validation.data;

    const result = await db.query(
      `INSERT INTO students
        (name, email, course, year, phone)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id`,
      [name, email, course, year, phone]
    );

    return res.status(201).json({
      success: true,
      message: "Student added successfully.",
      studentId: result.rows[0].id,
    });
  } catch (error) {
    console.error("ADD STUDENT ERROR:", error);

    if (error.code === "23505") {
      return res.status(409).json({
        success: false,
        message: "A student with this information already exists.",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Unable to add student.",
    });
  }
};

/* DELETE STUDENT */

const deleteStudent = async (req, res) => {
  try {
    const { id } = req.params;

    if (!validateId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid student ID.",
      });
    }

    const result = await db.query(
      "DELETE FROM students WHERE id = $1 RETURNING id",
      [id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({
        success: false,
        message: "Student not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Student deleted successfully.",
    });
  } catch (error) {
    console.error("DELETE STUDENT ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to delete student.",
    });
  }
};

/* UPDATE STUDENT */

const updateStudent = async (req, res) => {
  try {
    const { id } = req.params;

    if (!validateId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid student ID.",
      });
    }

    const validation = validateStudent(req.body);

    if (!validation.valid) {
      return res.status(400).json({
        success: false,
        message: validation.message,
      });
    }

    const { name, email, course, year, phone } = validation.data;

    const result = await db.query(
      `UPDATE students
       SET name = $1,
           email = $2,
           course = $3,
           year = $4,
           phone = $5
       WHERE id = $6
       RETURNING id`,
      [name, email, course, year, phone, id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({
        success: false,
        message: "Student not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Student updated successfully.",
    });
  } catch (error) {
    console.error("UPDATE STUDENT ERROR:", error);

    if (error.code === "23505") {
      return res.status(409).json({
        success: false,
        message: "A student with this information already exists.",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Unable to update student.",
    });
  }
};

module.exports = {
  getStudents,
  addStudent,
  deleteStudent,
  updateStudent,
};