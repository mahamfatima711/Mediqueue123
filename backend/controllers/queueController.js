const queueService = require("../services/queueService");
const consultationService = require("../services/consultationService");
const appointmentService = require("../services/appointmentService");
const asyncHandler = require("../utils/asyncHandler");

exports.checkIn = asyncHandler(async (req, res) => {
  const queue = await queueService.checkInAsPatient({ actor: req.user, appointmentId: req.body.appointmentId });
  res.status(201).json({ success: true, message: "Checked in successfully.", token: queue.tokenNumber, queue });
});

exports.myQueue = asyncHandler(async (req, res) => {
  res.json({ success: true, queue: await queueService.myQueueToday({ actor: req.user }) });
});

exports.doctorQueue = asyncHandler(async (req, res) => {
  const result = await queueService.doctorQueueToday({
    actor: req.user, doctorId: req.params.doctorId, date: req.query.date,
  });
  res.json({ success: true, ...result });
});

exports.departmentQueue = asyncHandler(async (req, res) => {
  res.json({ success: true, ...(await queueService.departmentQueueToday({ departmentId: req.params.departmentId })) });
});

const stageTarget = (req, forced) => forced || req.body.stage;

exports.setStage = asyncHandler(async (req, res) => {
  const queue = await queueService.advanceStage({
    actor: req.user, entryId: req.params.id, targetStage: stageTarget(req),
    consultationGuard: consultationService.requireConsultationForCompletion,
  });
  res.json({ success: true, message: `Stage set to ${queue.status}.`, queue });
});

exports.callPatient = asyncHandler(async (req, res) => {
  const queue = await queueService.advanceStage({
    actor: req.user, entryId: req.params.id, targetStage: "called",
  });
  res.json({ success: true, message: "Patient called.", queue });
});

exports.startConsultation = asyncHandler(async (req, res) => {
  const queue = await queueService.advanceStage({
    actor: req.user, entryId: req.params.id, targetStage: "in_consultation",
  });
  res.json({ success: true, message: "Consultation started.", queue });
});

exports.completePatient = asyncHandler(async (req, res) => {
  const queue = await queueService.advanceStage({
    actor: req.user, entryId: req.params.id, targetStage: "completed",
    consultationGuard: consultationService.requireConsultationForCompletion,
  });
  res.json({ success: true, message: "Patient visit completed.", queue });
});

exports.noShowPatient = asyncHandler(async (req, res) => {
  const queue = await queueService.advanceStage({
    actor: req.user, entryId: req.params.id, targetStage: "no_show",
  });
  res.json({ success: true, message: "Patient marked as no-show.", queue });
});

exports.setPriority = asyncHandler(async (req, res) => {
  const queue = await queueService.promotePriority({
    actor: req.user, entryId: req.params.id, level: req.body.level, reason: req.body.reason,
  });
  res.json({ success: true, message: "Priority override applied.", queue });
});

exports.availableSlots = asyncHandler(async (req, res) => {
  const { slots } = await appointmentService.availableSlots({
    doctorId: req.query.doctorId, date: req.query.date, excludeAppointmentId: req.query.excludeAppointmentId,
  });
  res.json({ success: true, slots });
});
