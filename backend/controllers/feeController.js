
const { pool: db } = require("../config/supabase");

const VALID_STATUSES = ["paid", "pending", "partial", "overdue"];

const isValidStudentId = (id) =>
  Number.isInteger(Number(id)) && Number(id) > 0;

const isValidAmount = (amount) =>
  typeof amount === "number" &&
  Number.isFinite(amount) &&
  amount > 0 &&
  Number.isSafeInteger(Math.round(amount * 100));

const isValidDate = (date) => {
  if (
    typeof date !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(date)
  ) {
    return false;
  }

  const parsed = new Date(`${date}T00:00:00.000Z`);

  return (
    !Number.isNaN(parsed.getTime()) &&
    parsed.toISOString().slice(0, 10) === date
  );
};

/* ADD FEE RECORD */

exports.addFee = async (req, res) => {
  try {
    const {
      student_id,
      amount,
      status,
      payment_date,
    } = req.body || {};

    if (!isValidStudentId(student_id)) {
      return res.status(400).json({
        success: false,
        message: "A valid student ID is required.",
      });
    }

    const numericAmount =
      typeof amount === "string" && amount.trim() !== ""
        ? Number(amount)
        : amount;

    if (!isValidAmount(numericAmount)) {
      return res.status(400).json({
        success: false,
        message: "Amount must be a positive valid number.",
      });
    }

    if (
      typeof status !== "string" ||
      !VALID_STATUSES.includes(status.toLowerCase())
    ) {
      return res.status(400).json({
        success: false,
        message: "Status must be paid, pending, partial or overdue.",
      });
    }

    const normalizedStatus = status.toLowerCase();

    if (
      payment_date !== null &&
      payment_date !== undefined &&
      payment_date !== "" &&
      !isValidDate(payment_date)
    ) {
      return res.status(400).json({
        success: false,
        message: "Payment date must be a valid YYYY-MM-DD date.",
      });
    }

    if (normalizedStatus === "paid" && !payment_date) {
      return res.status(400).json({
        success: false,
        message: "A payment date is required for paid records.",
      });
    }

    const students = await db.query(
      `SELECT id
       FROM students
       WHERE id = $1
       LIMIT 1`,
      [student_id]
    );

    if (students.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Student not found.",
      });
    }

    const result = await db.query(
      `INSERT INTO fees
        (student_id, amount, status, payment_date)
       VALUES ($1, $2, $3, $4)
       RETURNING id`,
      [
        student_id,
        numericAmount,
        normalizedStatus,
        payment_date || null,
      ]
    );

    return res.status(201).json({
      success: true,
      message: "Fee record added successfully.",
      feeId: result.rows[0].id,
    });
  } catch (error) {
    console.error("ADD FEE ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to add fee record.",
    });
  }
};

/* GET FEE RECORDS */

exports.getFees = async (req, res) => {
  try {
    const { student_id, status } = req.query;

    let sql = `
      SELECT *
      FROM fees
      WHERE 1 = 1
    `;

    const params = [];

    if (student_id !== undefined) {
      if (!isValidStudentId(student_id)) {
        return res.status(400).json({
          success: false,
          message: "Invalid student ID.",
        });
      }

      params.push(student_id);
      sql += ` AND student_id = $${params.length}`;
    }

    if (status !== undefined) {
      if (
        typeof status !== "string" ||
        !VALID_STATUSES.includes(status.toLowerCase())
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid fee status.",
        });
      }

      params.push(status.toLowerCase());
      sql += ` AND LOWER(status) = $${params.length}`;
    }

    sql += " ORDER BY id DESC";

    const result = await db.query(sql, params);

    return res.status(200).json({
      success: true,
      count: result.rows.length,
      data: result.rows,
    });
  } catch (error) {
    console.error("GET FEES ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve fee records.",
    });
  }
};