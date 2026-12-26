
const { pool: db } = require("../config/supabase");

/* ADD COURSE */

exports.addCourse = async (req, res) => {
  try {
    const { name, description } = req.body || {};

    const normalizedName =
      typeof name === "string" ? name.trim() : "";

    const normalizedDescription =
      typeof description === "string"
        ? description.trim()
        : "";

    if (!normalizedName) {
      return res.status(400).json({
        success: false,
        message: "Course name is required.",
      });
    }

    if (normalizedName.length > 150) {
      return res.status(400).json({
        success: false,
        message: "Course name cannot exceed 150 characters.",
      });
    }

    if (normalizedDescription.length > 1000) {
      return res.status(400).json({
        success: false,
        message: "Course description cannot exceed 1000 characters.",
      });
    }

    const result = await db.query(
      `INSERT INTO courses (name, description)
       VALUES ($1, $2)
       RETURNING id`,
      [
        normalizedName,
        normalizedDescription || null,
      ]
    );

    return res.status(201).json({
      success: true,
      message: "Course added successfully.",
      courseId: result.rows[0].id,
    });
  } catch (error) {
    console.error("ADD COURSE ERROR:", error);

    if (error.code === "23505") {
      return res.status(409).json({
        success: false,
        message: "A course with these details already exists.",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Unable to add course.",
    });
  }
};

/* GET COURSES */

exports.getCourses = async (req, res) => {
  try {
    const { search } = req.query;

    let sql = "SELECT * FROM courses";
    const params = [];

    if (search !== undefined) {
      if (
        typeof search !== "string" ||
        search.trim().length > 100
      ) {
        return res.status(400).json({
          success: false,
          message: "Search must be a string of at most 100 characters.",
        });
      }

      params.push(`%${search.trim()}%`);
      sql += ` WHERE name ILIKE $${params.length}`;
    }

    sql += " ORDER BY id DESC";

    const result = await db.query(sql, params);

    return res.status(200).json({
      success: true,
      count: result.rows.length,
      data: result.rows,
    });
  } catch (error) {
    console.error("GET COURSES ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve courses.",
    });
  }
};