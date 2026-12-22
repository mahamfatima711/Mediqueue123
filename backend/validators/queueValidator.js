const { body } = require("express-validator");

const stageRules = [
  body("stage").notEmpty().withMessage("stage is required.")
    .isIn(["waiting", "called", "in_consultation", "completed", "no_show"])
    .withMessage("Invalid stage value."),
];

const priorityRules = [
  body("level").notEmpty().withMessage("level is required.")
    .isIn(["normal", "urgent", "emergency"]).withMessage("Invalid priority level."),
  body("reason").notEmpty().withMessage("A reason is required for priority override.")
    .trim().isLength({ min: 3, max: 255 }),
];

const walkInRules = [
  body("reason").optional().trim().isLength({ max: 500 }),
  body("doctorId").optional({ checkFalsy: true }).isInt({ min: 1 }),
  body("departmentId").optional({ checkFalsy: true }).isInt({ min: 1 }),
  body("existingPatientId").optional({ checkFalsy: true }).isInt({ min: 1 }),
  body("newPatient.name").optional().trim().isLength({ min: 2 })
    .withMessage("Patient name must be at least 2 characters."),
  body("newPatient.email").optional({ checkFalsy: true }).isEmail()
    .withMessage("Provide a valid email or leave it blank."),
  body("newPatient.phone").optional({ checkFalsy: true }).trim(),
];

const checkinRules = [
  body("appointmentId").notEmpty().withMessage("appointmentId is required.")
    .isInt({ min: 1 }),
];

// Reception-side booking on behalf of a registered patient.
const staffBookRules = [
  body("patientId").notEmpty().withMessage("patientId is required.")
    .isInt({ min: 1 }).withMessage("patientId must be a positive integer."),
  body("doctorId").notEmpty().withMessage("doctorId is required.")
    .isInt({ min: 1 }).withMessage("doctorId must be a positive integer."),
  body("appointmentDate").notEmpty().withMessage("appointmentDate is required.")
    .isDate().withMessage("appointmentDate must be YYYY-MM-DD."),
  body("appointmentTime").notEmpty().withMessage("appointmentTime is required.")
    .matches(/^\d{2}:\d{2}$/).withMessage("appointmentTime must be HH:MM."),
  body("reason").optional().trim().isLength({ max: 500 }),
];

module.exports = { stageRules, priorityRules, walkInRules, checkinRules, staffBookRules };
