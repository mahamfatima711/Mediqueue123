const { body } = require("express-validator");
const { optionalTime, optionalDate, requiredDate } = require("./commonValidators");

const profileRules = [
  body("bio").optional().trim(),
  body("licenseNumber").optional({ checkFalsy: true }).trim(),
  body("experienceYears").optional({ checkFalsy: true }).isInt({ min: 0 })
    .withMessage("Experience must be a whole number >= 0."),
  body("consultationFee").optional({ checkFalsy: true }).isFloat({ min: 0 })
    .withMessage("Fee must be a number >= 0."),
  body("maxPatientsPerDay").optional({ checkFalsy: true }).isInt({ min: 1 })
    .withMessage("Max patients must be at least 1."),
  body("consultationDurationMinutes").optional({ checkFalsy: true }).isInt({ min: 5 }),
  optionalTime("availableFrom"),
  optionalTime("availableTo"),
  body("departmentId").optional({ checkFalsy: true }).isInt({ min: 1 }),
  body("weeklySchedule").optional().isArray(),
  body("isAvailable").optional().isBoolean(),
];

const patientProfileRules = [
  body("name").optional({ checkFalsy: true }).trim().isLength({ min: 2 })
    .withMessage("Name must be at least 2 characters."),
  body("gender").optional({ checkFalsy: true }).isIn(["male", "female", "other"])
    .withMessage("Gender must be male, female, or other."),
  body("bloodGroup").optional({ checkFalsy: true })
    .isIn(["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"])
    .withMessage("Invalid blood group."),
  optionalDate("dateOfBirth"),
  body("phone").optional({ checkFalsy: true }).trim(),
  body("emergencyContact").optional({ checkFalsy: true }).trim().isLength({ max: 100 }),
  body("medicalHistory").optional().trim(),
  body("address").optional().trim(),
];

const scheduleRules = [
  body("windows").notEmpty().withMessage("windows array is required.").isArray({ min: 1 }),
  body("windows.*.weekday").isInt({ min: 0, max: 6 }).withMessage("weekday must be 0-6."),
  optionalTime("windows.*.from"),
  optionalTime("windows.*.to"),
];

const leaveRules = [
  requiredDate("fromDate"),
  requiredDate("toDate"),
  body("reason").optional().trim(),
];

const blockRules = [
  requiredDate("date"),
  body("fromTime").notEmpty().matches(/^\d{2}:\d{2}$/).withMessage("fromTime must be HH:MM."),
  body("toTime").notEmpty().matches(/^\d{2}:\d{2}$/).withMessage("toTime must be HH:MM."),
  body("reason").optional().trim(),
];

module.exports = { profileRules, patientProfileRules, scheduleRules, leaveRules, blockRules };
