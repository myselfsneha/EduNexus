
const express = require("express");

const router = express.Router();

const { getHealth } = require("../controllers/healthController");

/**
 * @route   GET /health
 * @desc    Check EduNexus API health
 * @access  Public
 */
router.get("/", getHealth);

module.exports = router;