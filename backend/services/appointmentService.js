// Appointment lifecycle: booking, rescheduling, cancellation with reasons,
// status/notes updates, scoped reads, and staff-facing paged listing.
const { HttpError } = require("../utils/httpError");
const patientRepository = require("../repositories/patientRepository");
const appointmentRepository = require("../repositories/appointmentRepository");
const queueService = require("./queueService");
const slotService = require("./slotService");
const auditService = require("./auditService");
const notificationService = require("./notificationService");

const patientOfUser = async (userId) => {
  const patient = await patientRepository.findByUserId(userId);
  if (!patient) throw new HttpError(404, "Patient profile not found.");
  return patient;
};

const bookAppointment = async ({ actor, payload }) => {
  const patient = await patientOfUser(actor.id);
  const doctor = await slotService.assertBookable({
    doctorId: payload.doctorId,
    date: payload.appointmentDate,
    time: payload.appointmentTime,
    patientId: patient.id,
  });
  const saved = await appointmentRepository.saveNew({
    patient, doctor,
    appointmentDate: payload.appointmentDate,
    appointmentTime: payload.appointmentTime,
    reason: payload.reason || null,
    status: "scheduled",
    source: "online",
  });
  await auditService.appendAudit({
    actorId: actor.id, actorRole: actor.role,
    entity: "Appointment", entityId: saved.id, action: "create",
    next: auditService.snapshot(saved),
  });
  await notificationService.notify({
    userId: saved.patient?.user?.id,
    type: "appointment_booked",
    payload: {
      appointmentId: saved.id,
      doctorName: saved.doctor?.user?.name || "your doctor",
      date: saved.appointmentDate,
      time: String(saved.appointmentTime || "").slice(0, 5),
    },
  });
  return saved;
};

const rescheduleAppointment = async ({ actor, appointmentId, appointmentDate, appointmentTime }) => {
  const appointment = await appointmentRepository.findById(appointmentId);
  if (!appointment) throw new HttpError(404, "Appointment not found.");
  if (appointment.status !== "scheduled") {
    throw new HttpError(400, `Cannot reschedule an appointment with status: ${appointment.status}`);
  }
  const staff = ["receptionist", "admin"].includes(actor.role);
  if (!staff) {
    if (actor.role !== "patient") throw new HttpError(403, "Access denied.");
    const patient = await patientRepository.findByUserId(actor.id);
    if (!patient || Number(appointment.patient?.id) !== Number(patient.id)) {
      throw new HttpError(403, "You can only reschedule your own appointments.");
    }
  }
  await slotService.assertBookable({
    doctorId: appointment.doctor.id,
    date: appointmentDate,
    time: appointmentTime,
    excludeAppointmentId: appointment.id,
    patientId: appointment.patient?.id,
  });
  const prev = auditService.snapshot(appointment);
  appointment.appointmentDate = appointmentDate;
  appointment.appointmentTime = appointmentTime;
  appointment.rescheduledAt = new Date();
  const updated = await appointmentRepository.save(appointment);
  await queueService.invalidateForAppointment(updated, actor);
  await auditService.appendAudit({
    actorId: actor.id, actorRole: actor.role,
    entity: "Appointment", entityId: updated.id, action: "reschedule",
    prev, next: auditService.snapshot(updated),
  });
  await notificationService.notify({
    userId: updated.patient?.user?.id,
    type: "appointment_rescheduled",
    payload: {
      appointmentId: updated.id,
      doctorName: updated.doctor?.user?.name || "your doctor",
      date: updated.appointmentDate,
      time: String(updated.appointmentTime || "").slice(0, 5),
    },
  });
  return updated;
};

const cancelAppointment = async ({ actor, appointmentId, cancelReason }) => {
  const appointment = await appointmentRepository.findById(appointmentId);
  if (!appointment) throw new HttpError(404, "Appointment not found.");
  const staff = ["receptionist", "admin"].includes(actor.role);
  if (!staff) {
    if (actor.role !== "patient") throw new HttpError(403, "Access denied.");
    const patient = await patientRepository.findByUserId(actor.id);
    if (!patient || Number(appointment.patient?.id) !== Number(patient.id)) {
      throw new HttpError(403, "You can only cancel your own appointments.");
    }
  }
  if (appointment.status !== "scheduled") {
    throw new HttpError(400, `Cannot cancel an appointment with status: ${appointment.status}`);
  }
  const prev = auditService.snapshot(appointment);
  appointment.status = "cancelled";
  appointment.cancelledAt = new Date();
  appointment.cancelledByUserId = actor.id;
  appointment.cancelReason = cancelReason || null;
  const updated = await appointmentRepository.save(appointment);
  await queueService.invalidateForAppointment(updated, actor);
  await auditService.appendAudit({
    actorId: actor.id, actorRole: actor.role,
    entity: "Appointment", entityId: updated.id, action: "cancel",
    reason: cancelReason || null, prev, next: auditService.snapshot(updated),
  });
  await notificationService.notify({
    userId: updated.patient?.user?.id,
    type: "appointment_cancelled",
    payload: {
      appointmentId: updated.id,
      doctorName: updated.doctor?.user?.name || "your doctor",
      date: updated.appointmentDate,
    },
  });
  return updated;
};

const updateStatusAsDoctor = async ({ actor, appointmentId, status, notes }) => {
  const appointment = await appointmentRepository.findById(appointmentId);
  if (!appointment) throw new HttpError(404, "Appointment not found.");
  if (Number(appointment.doctor?.user?.id) !== Number(actor.id)) {
    throw new HttpError(403, "You can only update your own appointments.");
  }
  const allowed = ["scheduled", "completed", "cancelled", "no_show"];
  if (!allowed.includes(status)) throw new HttpError(400, `Invalid status. Must be one of: ${allowed.join(", ")}`);
  const prev = auditService.snapshot(appointment);
  appointment.status = status;
  if (notes !== undefined) appointment.notes = notes;
  const updated = await appointmentRepository.save(appointment);
  await auditService.appendAudit({
    actorId: actor.id, actorRole: actor.role,
    entity: "Appointment", entityId: updated.id, action: "status",
    prev, next: auditService.snapshot(updated),
  });
  return updated;
};

const saveConsultationNotes = async ({ actor, appointmentId, notes }) => {
  const appointment = await appointmentRepository.findById(appointmentId);
  if (!appointment) throw new HttpError(404, "Appointment not found.");
  if (Number(appointment.doctor?.user?.id) !== Number(actor.id)) {
    throw new HttpError(403, "Access denied.");
  }
  const prev = auditService.snapshot(appointment);
  appointment.notes = notes;
  appointment.status = "completed";
  const updated = await appointmentRepository.save(appointment);
  await auditService.appendAudit({
    actorId: actor.id, actorRole: actor.role,
    entity: "Appointment", entityId: updated.id, action: "notes",
    prev, next: auditService.snapshot(updated),
  });
  return updated;
};

const getAppointmentScoped = async ({ actor, appointmentId }) => {
  const appointment = await appointmentRepository.findById(appointmentId);
  if (!appointment) throw new HttpError(404, "Appointment not found.");
  const staff = ["admin", "receptionist"].includes(actor.role);
  const patientOwn = actor.role === "patient" &&
    Number(appointment.patient?.user?.id) === Number(actor.id);
  const doctorOwn = actor.role === "doctor" &&
    Number(appointment.doctor?.user?.id) === Number(actor.id);
  if (!staff && !patientOwn && !doctorOwn) throw new HttpError(403, "Access denied.");
  return appointment;
};

const listAppointmentsPaged = (query, page) => appointmentRepository.listPaged({ ...query, ...page });

const doctorDailyAppointments = async ({ actor, date }) =>
  appointmentRepository.listForDoctorAndDate(
    (await require("../services/doctorService").requireOwnDoctor(actor.id)).id,
    date
  );

const availableSlots = ({ doctorId, date, excludeAppointmentId }) =>
  slotService.availableSlots({ doctorId, date, excludeAppointmentId });

module.exports = {
  bookAppointment, rescheduleAppointment, cancelAppointment, updateStatusAsDoctor,
  saveConsultationNotes, getAppointmentScoped, listAppointmentsPaged,
  doctorDailyAppointments, availableSlots, patientOfUser,
};
