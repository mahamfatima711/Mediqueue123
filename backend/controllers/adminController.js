const adminService = require("../services/adminService");
const analyticsService = require("../services/analyticsService");
const reportService = require("../services/reportService");
const asyncHandler = require("../utils/asyncHandler");

exports.stats = asyncHandler(async (req, res) => {
  res.json({ success: true, stats: await adminService.getStats() });
});

exports.listUsers = asyncHandler(async (req, res) => {
  const page = require("../utils/pagination")(req.query, { limit: 10 });
  const [users, total] = await adminService.listUsers({
    role: req.query.role, search: req.query.search, page,
  });
  res.json({ success: true, page: page.page, limit: page.limit, total, users });
});

exports.toggleUser = asyncHandler(async (req, res) => {
  const user = await adminService.toggleUserStatus({ actor: req.user, userId: req.params.id });
  res.json({ success: true, message: `User ${user.isActive ? "activated" : "deactivated"} successfully.`, user });
});

exports.changeRole = asyncHandler(async (req, res) => {
  const user = await adminService.changeUserRole({ actor: req.user, userId: req.params.id, role: req.body.role });
  res.json({ success: true, message: "Role updated.", user });
});

exports.resetPassword = asyncHandler(async (req, res) => {
  const user = await adminService.resetUserPassword({
    actor: req.user, userId: req.params.id, newPassword: req.body.newPassword,
  });
  res.json({ success: true, message: `Password reset for ${user.email}.`, user });
});

exports.createDoctor = asyncHandler(async (req, res) => {
  const doctor = await adminService.createDoctorAccount({ actor: req.user, ...req.body });
  res.status(201).json({ success: true, message: `Doctor account created. Login: ${req.body.email} / ${req.body.password}`, doctor });
});

exports.createReceptionist = asyncHandler(async (req, res) => {
  const user = await adminService.createReceptionist({ actor: req.user, ...req.body });
  res.status(201).json({ success: true, message: `Receptionist account created. Login: ${req.body.email} / ${req.body.password}`, user: {
    id: user.id, name: user.name, email: user.email, role: user.role } });
});

exports.createPatient = asyncHandler(async (req, res) => {
  const patient = await adminService.createPatientAccount({ actor: req.user, ...req.body });
  res.status(201).json({ success: true, message: "Patient account created.", patient });
});

exports.getSettings = asyncHandler(async (req, res) => {
  res.json({ success: true, settings: await adminService.getSettings() });
});

exports.updateSetting = asyncHandler(async (req, res) => {
  const setting = await adminService.updateSetting({ actor: req.user, key: req.params.key, value: req.body.value });
  res.json({ success: true, message: `Setting "${req.params.key}" updated.`, setting });
});

exports.listAudit = asyncHandler(async (req, res) => {
  const page = require("../utils/pagination")(req.query, { limit: 25 });
  const [audit, total] = await adminService.listAudit({
    query: {
      entity: req.query.entity, entityId: req.query.entityId,
      actor: req.query.actor, action: req.query.action,
      from: req.query.from, to: req.query.to,
    },
    page,
  });
  res.json({ success: true, page: page.page, limit: page.limit, total, audit });
});

exports.analytics = asyncHandler(async (req, res) => {
  res.json({ success: true, ...(await analyticsService.computeAnalytics(req.query.period, req.query.anchor)) });
});

exports.report = asyncHandler(async (req, res) => {
  res.json({ success: true, ...(await reportService.buildReport(req.query.period, req.query.anchor)) });
});
