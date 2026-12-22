const patientService = require("../services/patientService");
const asyncHandler = require("../utils/asyncHandler");
const { HttpError } = require("../utils/httpError");

exports.getMyProfile = asyncHandler(async (req, res) => {
  const patient = await patientService.myProfile(req.user.id);
  res.json({ success: true, patient, reliability: await patientService.reliabilityOf(patient.id) });
});

exports.updateMyProfile = asyncHandler(async (req, res) => {
  const patient = await patientService.updateMyProfile({ userId: req.user.id, patch: req.body });
  res.json({ success: true, message: "Profile updated successfully.", patient });
});

exports.myAppointments = asyncHandler(async (req, res) => {
  res.json({ success: true, appointments: await patientService.myAppointments(req.user.id) });
});

exports.myConsultations = asyncHandler(async (req, res) => {
  const patient = await patientService.myProfile(req.user.id);
  const consultations = await require("../services/consultationService")
    .listForPatient({ actor: req.user, patientId: patient.id });
  res.json({ success: true, consultations });
});

// Staff (or the owning patient) read one patient's consultation history.
exports.getConsultationsForId = asyncHandler(async (req, res) => {
  const consultations = await require("../services/consultationService")
    .listForPatient({ actor: req.user, patientId: req.params.id });
  res.json({ success: true, consultations });
});

// Staff-facing referral history for one patient.
exports.listReferralsForId = asyncHandler(async (req, res) => {
  const referrals = await require("../repositories/referralRepository")
    .listForPatient(req.params.id);
  res.json({ success: true, referrals });
});

// Doctor-visible minimal patient directory (referral selection).
exports.directory = asyncHandler(async (req, res) => {
  const patients = await patientService.directoryForDoctor({ actor: req.user });
  res.json({ success: true, patients });
});

// Staff listing with search + pagination.
exports.listPatients = asyncHandler(async (req, res) => {
  const page = require("../utils/pagination")(req.query, { limit: 10 });
  const [patients, total] = await patientService.listPatients({
    search: req.query.search, gender: req.query.gender, ...page,
  });
  res.json({ success: true, page: page.page, limit: page.limit, total, patients });
});

exports.getPatient = asyncHandler(async (req, res) => {
  // Doctors may read a patient only when they share appointment history.
  if (req.user.role === "doctor") {
    const doctor = await require("../repositories/doctorRepository").findByUserId(req.user.id);
    const patient = await require("../repositories/patientRepository").findById(req.params.id);
    const shared = patient && doctor &&
      (await require("../repositories/appointmentRepository")
        .listBetweenPatientAndDoctor(patient.id, doctor.id)).length > 0;
    if (!shared) throw new HttpError(403, "Doctors may only view patients they have treated.");
  }
  res.json({ success: true, ...(await patientService.getPatientDetail(req.params.id)) });
});

exports.createPatient = asyncHandler(async (req, res) => {
  const patient = await patientService.createPatientByStaff({ actor: req.user, ...req.body });
  res.status(201).json({ success: true, message: "Patient registered.", patient });
});

exports.updatePatient = asyncHandler(async (req, res) => {
  const patient = await patientService.updatePatientByStaff({
    actor: req.user, patientId: req.params.id, patch: req.body,
  });
  res.json({ success: true, message: "Patient updated.", patient });
});

exports.deletePatient = asyncHandler(async (req, res) => {
  await patientService.deactivatePatient({ actor: req.user, patientId: req.params.id });
  res.json({ success: true, message: "Patient account deactivated; records retained." });
});
