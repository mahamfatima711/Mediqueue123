const { body } = require("express-validator");

const registerRules = [
  body("name").trim().notEmpty().withMessage("Name is required.")
    .isLength({ min: 2 }).withMessage("Name must be at least 2 characters."),
  body("email").trim().isEmail().withMessage("Valid email required.").normalizeEmail(),
  body("password").isLength({ min: 6 }).withMessage("Password must be at least 6 characters."),
  body("phone").optional({ checkFalsy: true }).trim().isLength({ max: 20 })
    .withMessage("Phone must be under 20 characters."),
];

const loginRules = [
  body("email").trim().isEmail().withMessage("Valid email required.").normalizeEmail(),
  body("password").notEmpty().withMessage("Password is required."),
];

const passwordRules = [
  body("currentPassword").notEmpty().withMessage("Current password is required."),
  body("newPassword").isLength({ min: 6 }).withMessage("New password must be at least 6 characters."),
];

const accountRules = [
  body("name").optional({ checkFalsy: true }).trim().isLength({ min: 2 }),
  body("phone").optional({ checkFalsy: true }).trim(),
];

module.exports = { registerRules, loginRules, passwordRules, accountRules };
