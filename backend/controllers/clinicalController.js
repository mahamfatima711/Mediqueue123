// Consultation + prescription + follow-up + referral + feedback surfaces that
// are keyed by their own entity ids (spec section 8 paths).
const consultationService = require("../services/consultationService");
const prescriptionService = require("../services/prescriptionService");
const followUpService = require("../services/followUpService");
const referralService = require("../services/referralService");
const feedbackService = require("../services/feedbackService");
const asyncHandler = require("../utils/asyncHandler");

// ── consultations ──
exports.getConsultation = asyncHandler(async (req, res) => {
  res.json({ success: true, consultation: await consultationService.getById({
    actor: req.user, consultationId: req.params.id }) });
});

exports.updateConsultation = asyncHandler(async (req, res) => {
  const consultation = await consultationService.update({
    actor: req.user, consultationId: req.params.id, patch: req.body,
  });
  res.json({ success: true, message: "Consultation updated.", consultation });
});

exports.createPrescription = asyncHandler(async (req, res) => {
  const prescription = await prescriptionService.createOrReplace({
    actor: req.user, consultationId: req.body.consultationId,
    notes: req.body.notes, medicines: req.body.medicines,
  });
  res.status(201).json({ success: true, message: "Prescription saved.", prescription });
});

exports.getPrescription = asyncHandler(async (req, res) => {
  res.json({ success: true, prescription: await prescriptionService.getById({
    actor: req.user, prescriptionId: req.params.id }) });
});

exports.listPrescriptionsForPatient = asyncHandler(async (req, res) => {
  const prescriptions = await prescriptionService.listForPatient({
    actor: req.user, patientId: req.params.id });
  res.json({ success: true, count: prescriptions.length, prescriptions });
});

exports.listPrescriptionsForConsultation = asyncHandler(async (req, res) => {
  res.json({ success: true, prescription: await prescriptionService.listForConsultation({
    actor: req.user, consultationId: req.params.id }) });
});

exports.addMedicine = asyncHandler(async (req, res) => {
  const item = await prescriptionService.addMedicine({
    actor: req.user, prescriptionId: req.params.id, medicine: req.body });
  res.status(201).json({ success: true, message: "Medicine added.", item });
});

exports.updateMedicine = asyncHandler(async (req, res) => {
  const item = await prescriptionService.updateMedicine({
    actor: req.user, prescriptionId: req.params.id, medicineId: req.params.medicineId, patch: req.body });
  res.json({ success: true, message: "Medicine updated.", item });
});

exports.deleteMedicine = asyncHandler(async (req, res) => {
  await prescriptionService.deleteMedicine({
    actor: req.user, prescriptionId: req.params.id, medicineId: req.params.medicineId });
  res.json({ success: true, message: "Medicine removed." });
});

// ── follow-ups ──
exports.myFollowUps = asyncHandler(async (req, res) => {
  res.json({ success: true, followUps: await followUpService.listMine({ actor: req.user }) });
});

exports.doctorFollowUps = asyncHandler(async (req, res) => {
  res.json({ success: true, followUps: await followUpService.listForDoctor({ actor: req.user }) });
});

// ── referrals ──
exports.createReferral = asyncHandler(async (req, res) => {
  const referral = await referralService.create({ actor: req.user, payload: req.body });
  res.status(201).json({ success: true, message: "Referral created.", referral });
});

exports.listReferrals = asyncHandler(async (req, res) => {
  res.json({ success: true, ...(await referralService.list({ actor: req.user })) });
});

exports.updateReferralStatus = asyncHandler(async (req, res) => {
  const referral = await referralService.updateStatus({
    actor: req.user, referralId: req.params.id, status: req.body.status });
  res.json({ success: true, message: `Referral marked ${req.body.status}.`, referral });
});

// ── feedback ──
exports.myFeedback = asyncHandler(async (req, res) => {
  const feedback = await feedbackService.listMine({ actor: req.user });
  res.json({ success: true, count: feedback.length, feedback });
});

exports.allFeedback = asyncHandler(async (req, res) => {
  res.json({ success: true, feedback: await feedbackService.listAllForAdmin(),
    overall: await feedbackService.overallAverage() });
});

exports.doctorRatings = asyncHandler(async (req, res) => {
  res.json({ success: true, ratings: await feedbackService.ratingsForAllDoctors() });
});
