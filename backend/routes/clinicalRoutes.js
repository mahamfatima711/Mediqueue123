// Mounted at /api/consultations.
const express = require("express");
const clinical = require("../controllers/clinicalController");
const { protect, authorize } = require("../middleware/authMiddleware");
const validate = require("../middleware/validateMiddleware");
const { consultationRules } = require("../validators/appointmentValidator");

const router = express.Router();

router.get("/:id", protect, clinical.getConsultation);
router.put("/:id", protect, authorize("doctor", "admin"), consultationRules, validate, clinical.updateConsultation);

module.exports = router;
