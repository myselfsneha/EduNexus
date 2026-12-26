
const express = require("express");

const router = express.Router();

const {
  register,
  login,
  getProfile,
  updateProfile,
} = require("../controllers/authController");

const authMiddleware = require("../middleware/authMiddleware");

/* Public Authentication Routes */

router.post("/register", register);
router.post("/login", login);

/* Authenticated Account Routes */

router.get("/me", authMiddleware, getProfile);
router.put("/update-profile", authMiddleware, updateProfile);

module.exports = router;