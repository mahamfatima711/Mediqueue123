// Mounted at /api/follow-ups.
const express = require("express");
const clinical = require("../controllers/clinicalController");
const { protect, authorize } = require("../middleware/authMiddleware");

const router = express.Router();

router.get("/mine", protect, authorize("patient"), clinical.myFollowUps);
router.get("/doctor", protect, authorize("doctor"), clinical.doctorFollowUps);

module.exports = router;
