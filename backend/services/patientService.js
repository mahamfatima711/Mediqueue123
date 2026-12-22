// Patient profile management, staff-facing registration/updates, paged
// search, reliability counters, and visit-history assembly.
const { HttpError } = require("../utils/httpError");
const bcrypt = require("bcryptjs");
const userRepository = require("../repositories/userRepository");
const patientRepository = require("../repositories/patientRepository");
const appointmentRepository = require("../repositories/appointmentRepository");
const consultationRepository = require("../repositories/consultationRepository");
const prescriptionRepository = require("../repositories/prescriptionRepository");
const auditService = require("./auditService");

const requireMyPatient = async (userId) => {
  const patient = await patientRepository.findByUserId(userId);
  if (!patient) throw new HttpError(404, "Patient profile not found.");
  return patient;
};

const myProfile = (userId) => requireMyPatient(userId);

const updateMyProfile = async ({ userId, patch }) => {
  const patient = await requireMyPatient(userId);
  const prev = auditService.snapshot(patient);
  const fields = ["dateOfBirth", "gender", "bloodGroup", "address", "emergencyContact", "medicalHistory"];
  fields.forEach((f) => { if (patch[f] !== undefined) patient[f] = patch[f]; });
  const saved = await patientRepository.save(patient);
  if (patch.name || patch.phone !== undefined) {
    const user = await userRepository.findById(userId);
    if (patch.name) user.name = patch.name;
    if (patch.phone !== undefined) user.phone = patch.phone || null;
    saved.user = await userRepository.save(user);
  }
  await auditService.appendAudit({
    actorId: userId, actorRole: "patient",
    entity: "Patient", entityId: saved.id, action: "update", prev, next: auditService.snapshot(saved),
  });
  return saved;
};

const myAppointments = async (userId) => {
  const patient = await requireMyPatient(userId);
  return appointmentRepository.listForPatient(patient.id);
};

// No-show/cancellation counters for reliability displays.
const reliabilityOf = async (patientId) => {
  const rows = await appointmentRepository.listForPatient(patientId);
  return {
    total: rows.length,
    completed: rows.filter((a) => a.status === "completed").length,
    cancelled: rows.filter((a) => a.status === "cancelled").length,
    noShows: rows.filter((a) => a.status === "no_show").length,
  };
};

const listPatients = ({ search, gender, page, limit, skip }) =>
  patientRepository.searchPaged({ search, gender, skip, limit });

const getPatientDetail = async (patientId) => {
  const patient = await patientRepository.findById(patientId);
  if (!patient) throw new HttpError(404, "Patient not found.");
  const [appointments, consultations, prescriptions, reliability] = await Promise.all([
    appointmentRepository.listForPatient(patient.id),
    consultationRepository.listForPatient(patient.id),
    prescriptionRepository.listForPatient(patient.id),
    reliabilityOf(patient.id),
  ]);
  return { patient, appointments, consultations, prescriptions, reliability };
};

// Doctor-scoped minimal patient directory for referral selection: only
// patients the doctor has actually treated, names only — no clinical rows.
const directoryForDoctor = async ({ actor }) => {
  const doctorRepository = require("../repositories/doctorRepository");
  const own = await doctorRepository.findByUserId(actor.id);
  if (!own) return [];
  const rows = await appointmentRepository.listForDoctor(own.id);
  const seen = new Map();
  rows.forEach((appointment) => {
    const patient = appointment.patient;
    if (patient?.id && !seen.has(patient.id)) {
      seen.set(patient.id, {
        id: patient.id,
        name: patient.user?.name || `Patient #${patient.id}`,
      });
    }
  });
  return [...seen.values()];
};

const createPatientByStaff = async ({ actor, name, email, phone, password, ...profile }) => {
  if (email) {
    const clash = await userRepository.findByEmail(email);
    if (clash) throw new HttpError(409, "A user with that email already exists.");
  }
  const finalEmail = (email || "").trim() || `patient.${Date.now()}@mediqueue.local`;
  const user = await userRepository.saveNew({
    name, email: finalEmail,
    passwordHash: await bcrypt.hash(password || `patient-${Date.now()}`, 10),
    phone: phone || null,
    role: "patient",
  });
  const patient = await patientRepository.saveNew({ user, ...profile });
  await auditService.appendAudit({
    actorId: actor.id, actorRole: actor.role,
    entity: "Patient", entityId: patient.id, action: "create",
    next: auditService.snapshot(patient),
  });
  return patient;
};

const updatePatientByStaff = async ({ actor, patientId, patch }) => {
  const patient = await patientRepository.findById(patientId);
  if (!patient) throw new HttpError(404, "Patient not found.");
  const prev = auditService.snapshot(patient);
  const fields = ["dateOfBirth", "gender", "bloodGroup", "address", "emergencyContact", "medicalHistory"];
  fields.forEach((f) => { if (patch[f] !== undefined) patient[f] = patch[f]; });
  const saved = await patientRepository.save(patient);
  if (patch.name || patch.phone !== undefined) {
    const user = patient.user || (await userRepository.findById(saved.user.id));
    if (patch.name) user.name = patch.name;
    if (patch.phone !== undefined) user.phone = patch.phone || null;
    await userRepository.save(user);
  }
  await auditService.appendAudit({
    actorId: actor.id, actorRole: actor.role,
    entity: "Patient", entityId: saved.id, action: "update",
    prev, next: auditService.snapshot(saved),
  });
  return saved;
};

// DELETE semantics: deactivate the account, never destroy clinical history.
const deactivatePatient = async ({ actor, patientId }) => {
  const patient = await patientRepository.findById(patientId);
  if (!patient) throw new HttpError(404, "Patient not found.");
  const user = await userRepository.findById(patient.user.id);
  user.isActive = false;
  await userRepository.save(user);
  await auditService.appendAudit({
    actorId: actor.id, actorRole: actor.role,
    entity: "Patient", entityId: patient.id, action: "deactivate",
    reason: "Account deactivated; records retained", next: { isActive: false },
  });
  return { id: patient.id, isActive: false };
};

module.exports = {
  requireMyPatient, myProfile, updateMyProfile, myAppointments, reliabilityOf,
  listPatients, directoryForDoctor, getPatientDetail,
  createPatientByStaff, updatePatientByStaff, deactivatePatient,
};
