
const express = require("express");

const router = express.Router();

const authMiddleware = require("../middleware/authMiddleware");
const adminMiddleware = require("../middleware/adminMiddleware");

const {
  createRequest,
  getRequests,
  getRequestById,
  approveRequest,
  rejectRequest,
} = require("../controllers/impactController");

// Campus Impact Engine is an administrator workflow.
router.use(authMiddleware);
router.use(adminMiddleware);

router.post("/requests", createRequest);
router.get("/requests", getRequests);
router.get("/requests/:id", getRequestById);
router.post("/requests/:id/approve", approveRequest);
router.post("/requests/:id/reject", rejectRequest);

module.exports = router;