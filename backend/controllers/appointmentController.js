const appointmentService = require("../services/appointmentService");
const consultationService = require("../services/consultationService");
const prescriptionService = require("../services/prescriptionService");
const followUpService = require("../services/followUpService");
const feedbackService = require("../services/feedbackService");
const asyncHandler = require("../utils/asyncHandler");

exports.book = asyncHandler(async (req, res) => {
  const appointment = await appointmentService.bookAppointment({ actor: req.user, payload: req.body });
  res.status(201).json({ success: true, message: "Appointment booked successfully.", appointment });
});

exports.reschedule = asyncHandler(async (req, res) => {
  const appointment = await appointmentService.rescheduleAppointment({
    actor: req.user, appointmentId: req.params.id, ...req.body,
  });
  res.json({ success: true, message: "Appointment rescheduled successfully.", appointment });
});

exports.cancel = asyncHandler(async (req, res) => {
  const appointment = await appointmentService.cancelAppointment({
    actor: req.user, appointmentId: req.params.id, cancelReason: req.body.cancelReason,
  });
  res.json({ success: true, message: "Appointment cancelled successfully.", appointment });
});

exports.updateStatus = asyncHandler(async (req, res) => {
  const appointment = await appointmentService.updateStatusAsDoctor({
    actor: req.user, appointmentId: req.params.id, status: req.body.status, notes: req.body.notes,
  });
  res.json({ success: true, message: "Appointment status updated.", appointment });
});

exports.saveNotes = asyncHandler(async (req, res) => {
  const appointment = await appointmentService.saveConsultationNotes({
    actor: req.user, appointmentId: req.params.id, notes: req.body.notes,
  });
  res.json({ success: true, message: "Notes saved.", appointment });
});

exports.getAppointment = asyncHandler(async (req, res) => {
  res.json({ success: true, appointment: await appointmentService.getAppointmentScoped({
    actor: req.user, appointmentId: req.params.id }) });
});

exports.listAppointments = asyncHandler(async (req, res) => {
  const page = require("../utils/pagination")(req.query, { limit: 10 });
  const [appointments, total] = await appointmentService.listAppointmentsPaged({
    status: req.query.status, doctorId: req.query.doctorId,
    patientId: req.query.patientId, date: req.query.date,
    search: req.query.search, page,
  });
  res.json({ success: true, page: page.page, limit: page.limit, total, appointments });
});

// ── appointment-scoped clinical endpoints ──
exports.getConsultationBundle = asyncHandler(async (req, res) => {
  res.json({ success: true, ...(await consultationService.getForAppointment({
    actor: req.user, appointmentId: req.params.id })) });
});

exports.createConsultation = asyncHandler(async (req, res) => {
  const consultation = await consultationService.create({ actor: req.user, appointmentId: req.params.id, ...req.body });
  res.status(201).json({ success: true, message: "Consultation recorded.", consultation });
});

exports.createFollowUp = asyncHandler(async (req, res) => {
  const result = await followUpService.createFromAppointment({
    actor: req.user, appointmentId: req.params.id, payload: req.body,
  });
  res.status(201).json({ success: true, message: "Follow-up recorded.", ...result });
});

exports.getFeedback = asyncHandler(async (req, res) => {
  res.json({ success: true, feedback: await feedbackService.getForAppointment({
    actor: req.user, appointmentId: req.params.id }) });
});

exports.submitFeedback = asyncHandler(async (req, res) => {
  const feedback = await feedbackService.submit({
    actor: req.user, appointmentId: req.params.id, ...req.body,
  });
  const edited = !!feedback.editedAt;
  return res.status(edited ? 200 : 201).json({
    success: true,
    message: edited ? "Feedback updated." : "Thank you — feedback recorded.",
    feedback,
  });
});

// Consultation id-scoped prescription writes (spec: POST /api/prescriptions).
exports.savePrescriptionFromAppointment = asyncHandler(async (req, res) => {
  const bundle = await consultationService.getForAppointment({ actor: req.user, appointmentId: req.params.id });
  if (!bundle.consultation) {
    return res.status(400).json({ success: false, message: "Record the consultation before issuing prescriptions." });
  }
  const prescription = await prescriptionService.createOrReplace({
    actor: req.user, consultationId: bundle.consultation.id,
    notes: req.body.notes, medicines: req.body.medicines,
  });
  res.status(201).json({ success: true, message: "Prescription saved.", prescription });
});
