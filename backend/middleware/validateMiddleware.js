// Rejects requests whose express-validator rules failed, with the uniform
// { success, errors } envelope the frontend renders inline.
const { validationResult } = require("express-validator");

module.exports = (req, res, next) => {
  const errors = validationResult(req);
  if (errors.isEmpty()) return next();
  return res.status(400).json({ success: false, errors: errors.array() });
};
