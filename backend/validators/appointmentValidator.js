const { body } = require("express-validator");
const { requiredDate, requiredTime, optionalDate, optionalTime } = require("./commonValidators");

const bookRules = [
  body("doctorId").notEmpty().withMessage("doctorId is required.")
    .isInt({ min: 1 }).withMessage("doctorId must be a positive integer."),
  requiredDate("appointmentDate"),
  requiredTime("appointmentTime"),
  body("reason").optional().trim().isLength({ max: 500 }),
];

const rescheduleRules = [requiredDate("appointmentDate"), requiredTime("appointmentTime")];

const cancelRules = [
  body("cancelReason").optional().trim().isLength({ max: 255 })
    .withMessage("Cancellation reason must be under 255 characters."),
];

const statusRules = [
  body("status").notEmpty().withMessage("status is required.")
    .isIn(["scheduled", "completed", "cancelled", "no_show"]).withMessage("Invalid status value."),
];

const notesRules = [body("notes").notEmpty().withMessage("Notes cannot be empty.")];

const consultationRules = [
  body("symptoms").optional().trim().isLength({ max: 4000 }),
  body("observations").optional().trim().isLength({ max: 4000 }),
  body("diagnosis").optional().trim().isLength({ max: 2000 }),
  body("summary").optional().trim().isLength({ max: 4000 }),
];

const followUpRules = [
  optionalDate("appointmentDate"),
  optionalTime("appointmentTime"),
  body("reason").optional().trim().isLength({ max: 500 }),
  body("decline").optional().isBoolean(),
];

const prescriptionRules = [
  body("consultationId").notEmpty().withMessage("consultationId is required.")
    .isInt({ min: 1 }),
  body("notes").optional().trim().isLength({ max: 2000 }),
  body("medicines").notEmpty().withMessage("medicines array is required.").isArray({ min: 1 }),
  body("medicines.*.medicineName").trim().notEmpty().withMessage("Every medicine needs a name.")
    .isLength({ max: 150 }),
  body("medicines.*.dosage").optional().trim().isLength({ max: 100 }),
  body("medicines.*.frequency").optional().trim().isLength({ max: 100 }),
  body("medicines.*.durationDays").optional({ checkFalsy: true }).isInt({ min: 1 })
    .withMessage("Duration must be a positive number of days."),
  body("medicines.*.instructions").optional().trim().isLength({ max: 1000 }),
];

const medicineRules = [
  body("medicineName").optional({ checkFalsy: true }).trim().isLength({ min: 1, max: 150 }),
  body("dosage").optional().trim().isLength({ max: 100 }),
  body("frequency").optional().trim().isLength({ max: 100 }),
  body("durationDays").optional({ checkFalsy: true }).isInt({ min: 1 }),
  body("instructions").optional().trim().isLength({ max: 1000 }),
  body("position").optional({ checkFalsy: true }).isInt({ min: 0 }),
];

const feedbackRules = [
  body("rating").notEmpty().withMessage("rating is required.")
    .isInt({ min: 1, max: 5 }).withMessage("Rating must be an integer from 1 to 5."),
  body("comment").optional().trim().isLength({ max: 1000 }),
];

module.exports = {
  bookRules, rescheduleRules, cancelRules, statusRules, notesRules,
  consultationRules, followUpRules, prescriptionRules, medicineRules, feedbackRules,
};
