// Mounted at /api/feedback.
const express = require("express");
const clinical = require("../controllers/clinicalController");
const { protect, authorize } = require("../middleware/authMiddleware");

const router = express.Router();

router.get("/mine", protect, authorize("patient"), clinical.myFeedback);
router.get("/doctors", clinical.doctorRatings);
router.get("/", protect, authorize("admin"), clinical.allFeedback);

module.exports = router;
