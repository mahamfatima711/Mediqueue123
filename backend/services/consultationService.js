// Consultation records: doctor-authored symptoms/observations/diagnosis/
// summary, edit-window rules, scoped reads, and doctor-patient history.
const { HttpError } = require("../utils/httpError");
const appointmentRepository = require("../repositories/appointmentRepository");
const consultationRepository = require("../repositories/consultationRepository");
const prescriptionRepository = require("../repositories/prescriptionRepository");
const auditService = require("./auditService");

const canView = (actor, appointment) =>
  ["admin", "receptionist"].includes(actor.role) ||
  (actor.role === "patient" && Number(appointment.patient?.user?.id) === Number(actor.id)) ||
  (actor.role === "doctor" && Number(appointment.doctor?.user?.id) === Number(actor.id));

const canMutate = (actor, appointment) =>
  actor.role === "admin" ||
  (actor.role === "doctor" && Number(appointment.doctor?.user?.id) === Number(actor.id));

const loadAppointment = async (appointmentId) => {
  const appointment = await appointmentRepository.findById(appointmentId);
  if (!appointment) throw new HttpError(404, "Appointment not found.");
  return appointment;
};

const getForAppointment = async ({ actor, appointmentId }) => {
  const appointment = await loadAppointment(appointmentId);
  if (!canView(actor, appointment)) throw new HttpError(403, "Access denied.");
  const consultation = await consultationRepository.findByAppointment(appointment.id);
  const prescription = consultation
    ? await prescriptionRepository.findByConsultation(consultation.id)
    : null;
  const medicines = prescription
    ? await prescriptionRepository.medicinesOfPrescription(prescription.id)
    : [];
  return {
    consultation,
    prescription: prescription ? { ...prescription, medicines } : null,
    appointment: {
      id: appointment.id,
      appointmentDate: appointment.appointmentDate,
      appointmentTime: String(appointment.appointmentTime || "").slice(0, 5),
      status: appointment.status,
      source: appointment.source,
      reason: appointment.reason,
      notes: appointment.notes,
      followUpOfId: appointment.followUpOfId,
      patient: appointment.patient
        ? { id: appointment.patient.id, name: appointment.patient.user?.name, phone: appointment.patient.user?.phone,
            dateOfBirth: appointment.patient.dateOfBirth, gender: appointment.patient.gender,
            bloodGroup: appointment.patient.bloodGroup, medicalHistory: appointment.patient.medicalHistory }
        : null,
      doctor: appointment.doctor
        ? { id: appointment.doctor.id, name: appointment.doctor.user?.name, department: appointment.doctor.department?.name }
        : null,
    },
  };
};

const getById = async ({ actor, consultationId }) => {
  const row = await consultationRepository.findById(consultationId);
  if (!row) throw new HttpError(404, "Consultation not found.");
  if (!canView(actor, row.appointment)) throw new HttpError(403, "Access denied.");
  return row;
};

const create = async ({ actor, appointmentId, symptoms, observations, diagnosis, summary }) => {
  const appointment = await loadAppointment(appointmentId);
  if (!canMutate(actor, appointment)) throw new HttpError(403, "Only the treating doctor (or admin) may record this consultation.");
  const existing = await consultationRepository.findByAppointment(appointment.id);
  if (existing) throw new HttpError(409, "A consultation record already exists for this appointment.");
  if (![symptoms, observations, diagnosis, summary].some((v) => String(v || "").trim())) {
    throw new HttpError(400, "Provide at least one clinical field (symptoms, observations, diagnosis, or summary).");
  }
  const saved = await consultationRepository.saveNew({
    appointment,
    doctor: appointment.doctor,
    patient: appointment.patient,
    symptoms: symptoms || null,
    observations: observations || null,
    diagnosis: diagnosis || null,
    summary: summary || null,
  });
  await auditService.appendAudit({
    actorId: actor.id, actorRole: actor.role,
    entity: "Consultation", entityId: saved.id, action: "create",
    next: auditService.snapshot(saved),
  });
  return saved;
};

const update = async ({ actor, consultationId, patch }) => {
  const row = await consultationRepository.findById(consultationId);
  if (!row) throw new HttpError(404, "Consultation not found.");
  if (!canMutate(actor, row.appointment)) throw new HttpError(403, "Access denied.");
  if (actor.role !== "admin") {
    const last = new Date(row.updatedAt || row.createdAt).getTime();
    if (Date.now() - last > 24 * 60 * 60 * 1000) {
      throw new HttpError(403, "The 24-hour edit window has closed. Ask an administrator to amend this record.");
    }
  }
  const prev = auditService.snapshot(row);
  ["symptoms", "observations", "diagnosis", "summary"].forEach((f) => {
    if (patch[f] !== undefined) row[f] = patch[f];
  });
  const saved = await consultationRepository.save(row);
  await auditService.appendAudit({
    actorId: actor.id, actorRole: actor.role,
    entity: "Consultation", entityId: saved.id, action: "edit",
    prev, next: auditService.snapshot(saved),
  });
  return saved;
};

const listForPatient = async ({ actor, patientId }) => {
  const patient = await require("../repositories/patientRepository").findById(patientId);
  if (!patient) throw new HttpError(404, "Patient not found.");
  const staff = ["admin", "receptionist"].includes(actor.role);
  const own = actor.role === "patient" &&
    Number(patient.user?.id) === Number(actor.id);
  if (!staff && !own) throw new HttpError(403, "Access denied.");
  return consultationRepository.listForPatient(patient.id);
};

// Doctor-scoped shared visit history with one patient (spec: doctors see only
// information tied to their authorized consultations).
const doctorPatientHistory = async ({ actor, doctorId, patientId }) => {
  if (actor.role === "doctor") {
    const own = await require("../repositories/doctorRepository").findByUserId(actor.id);
    if (!own || Number(own.id) !== Number(doctorId)) {
      throw new HttpError(403, "You can only view your own patients' history.");
    }
  } else if (actor.role !== "admin") {
    throw new HttpError(403, "Access denied.");
  }
  const appointments = await appointmentRepository.listBetweenPatientAndDoctor(patientId, doctorId);
  const consultations = await consultationRepository.listAll();
  const prescriptions = await prescriptionRepository.listAll();
  const byAppointment = {};
  consultations.forEach((c) => { byAppointment[c.appointment?.id] = c; });
  return appointments.map((a) => {
    const c = byAppointment[a.id] || null;
    return {
      id: a.id,
      appointmentDate: a.appointmentDate,
      appointmentTime: String(a.appointmentTime || "").slice(0, 5),
      status: a.status,
      source: a.source,
      reason: a.reason,
      followUpOfId: a.followUpOfId,
      hasConsultation: !!c,
      diagnosis: c?.diagnosis || null,
      summary: c?.summary || null,
      prescriptionCount: c
        ? prescriptions.filter((p) => p.consultation?.id === c.id).length
        : 0,
    };
  });
};

// Guard used before a queue entry may be marked completed.
const requireConsultationForCompletion = async (appointmentId) => {
  const row = await consultationRepository.findByAppointment(appointmentId);
  if (!row) {
    throw new HttpError(400, "Record the consultation (notes, diagnosis, summary) before completing this visit.");
  }
  return row;
};

module.exports = {
  getForAppointment, getById, create, update, listForPatient,
  doctorPatientHistory, requireConsultationForCompletion,
};
