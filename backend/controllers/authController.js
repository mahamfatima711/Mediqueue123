// HTTP edge for authentication. Body shape checks live in validators.
const authService = require("../services/authService");
const asyncHandler = require("../utils/asyncHandler");

exports.register = asyncHandler(async (req, res) => {
  const result = await authService.registerPatient(req.body);
  res.status(201).json({ success: true, message: "Account created successfully.", ...result });
});

exports.login = asyncHandler(async (req, res) => {
  const result = await authService.login(req.body);
  res.json({ success: true, message: "Login successful.", ...result });
});

exports.me = asyncHandler(async (req, res) => {
  res.json({ success: true, user: await authService.me(req.user.id) });
});

exports.changePassword = asyncHandler(async (req, res) => {
  await authService.changePassword({ userId: req.user.id, ...req.body });
  res.json({ success: true, message: "Password updated successfully." });
});

exports.updateAccount = asyncHandler(async (req, res) => {
  const user = await authService.updateAccount({ userId: req.user.id, patch: req.body });
  res.json({ success: true, message: "Account updated.", user });
});
