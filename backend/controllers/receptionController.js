const walkInService = require("../services/walkInService");
const notificationListService = require("../services/notificationServiceList");
const asyncHandler = require("../utils/asyncHandler");

exports.walkIn = asyncHandler(async (req, res) => {
  const result = await walkInService.registerWalkIn({ actor: req.user, payload: req.body });
  res.status(201).json({ success: true, message: "Walk-in registered and token issued.", ...result });
});

exports.checkIn = asyncHandler(async (req, res) => {
  const result = await walkInService.checkInAppointment({ actor: req.user, appointmentId: req.params.appointmentId });
  res.status(201).json({ success: true, message: "Patient checked in.", ...result });
});

exports.dashboard = asyncHandler(async (req, res) => {
  res.json({ success: true, ...(await walkInService.getDashboard()) });
});

exports.bookForPatient = asyncHandler(async (req, res) => {
  const appointment = await walkInService.bookForPatient({ actor: req.user, payload: req.body });
  res.status(201).json({ success: true, message: "Appointment booked for the patient.", appointment });
});

exports.notifications = asyncHandler(async (req, res) => {
  res.json({ success: true, ...(await notificationListService.listMine({ actor: req.user })) });
});
