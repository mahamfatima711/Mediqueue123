// Mounted at /api/referrals.
const express = require("express");
const { body } = require("express-validator");
const clinical = require("../controllers/clinicalController");
const { protect, authorize } = require("../middleware/authMiddleware");
const validate = require("../middleware/validateMiddleware");

const router = express.Router();
router.use(protect, authorize("doctor", "admin"));

router.post("/", [
  body("patientId").notEmpty().withMessage("patientId is required.").isInt({ min: 1 }),
  body("reason").optional().trim().isLength({ max: 1000 }),
  body("urgency").optional().isIn(["routine", "urgent"]).withMessage("Urgency must be routine or urgent."),
  body("toDoctorId").optional({ checkFalsy: true }).isInt({ min: 1 }),
  body("toDepartmentId").optional({ checkFalsy: true }).isInt({ min: 1 }),
], validate, clinical.createReferral);

router.get("/", clinical.listReferrals);

router.patch("/:id/status", [
  body("status").notEmpty().withMessage("status is required.")
    .isIn(["open", "accepted", "completed", "declined"]).withMessage("Invalid referral status."),
], validate, clinical.updateReferralStatus);

module.exports = router;
