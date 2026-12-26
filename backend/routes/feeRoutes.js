
const express = require("express");

const router = express.Router();

const {
  addFee,
  getFees,
} = require("../controllers/feeController");

const authMiddleware = require("../middleware/authMiddleware");
const adminMiddleware = require("../middleware/adminMiddleware");

/* All fee routes require authentication */
router.use(authMiddleware);

/* Fee Management — Admin Only */
router.post("/", adminMiddleware, addFee);
router.get("/", adminMiddleware, getFees);

module.exports = router;