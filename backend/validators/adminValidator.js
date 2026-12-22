const { body } = require("express-validator");
const { optionalTime } = require("./commonValidators");

const staffAccountRules = [
  body("name").trim().notEmpty().withMessage("Name is required."),
  body("email").trim().isEmail().withMessage("Valid email is required.").normalizeEmail(),
  body("password").isLength({ min: 6 }).withMessage("Password must be at least 6 characters."),
  body("phone").optional({ checkFalsy: true }).trim(),
];

const doctorExtraRules = [
  body("departmentId").optional({ checkFalsy: true }).isInt(),
  body("licenseNumber").optional({ checkFalsy: true }).trim(),
  body("experienceYears").optional({ checkFalsy: true }).isInt({ min: 0 }),
  body("consultationFee").optional({ checkFalsy: true }).isFloat({ min: 0 }),
  body("maxPatientsPerDay").optional({ checkFalsy: true }).isInt({ min: 1 }),
  body("consultationDurationMinutes").optional({ checkFalsy: true }).isInt({ min: 5 }),
  optionalTime("availableFrom"),
  optionalTime("availableTo"),
  body("weeklySchedule").optional().isArray(),
];

const settingRules = [
  body("value").notEmpty().withMessage("value is required.")
    .isFloat({ min: 0 }).withMessage("value must be a non-negative number."),
];

const roleRules = [
  body("role").notEmpty().withMessage("role is required.")
    .isIn(["patient", "doctor", "receptionist", "admin"]),
];

const departmentRules = [
  body("name").trim().notEmpty().withMessage("Department name is required.")
    .isLength({ max: 100 }).withMessage("Name must be under 100 characters."),
  body("description").optional().trim(),
];

const clinicRules = [
  body("roomIdentifier").trim().notEmpty().withMessage("Room identifier is required.")
    .isLength({ max: 50 }).withMessage("Room identifier must be under 50 characters."),
  body("location").optional().trim(),
];

module.exports = {
  staffAccountRules, doctorExtraRules, settingRules, roleRules,
  departmentRules, clinicRules,
};
