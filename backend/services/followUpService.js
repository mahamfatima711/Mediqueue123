// Follow-up scheduling and linkage to originating consultations.
//Fallow-up schedule is created by the  assigned doctor or admin
const { HttpError } = require("../utils/httpError");
const appointmentRepository = require("../repositories/appointmentRepository");
const followUpRepository = require("../repositories/followUpRepository");
const patientRepository = require("../repositories/patientRepository");
const slotService = require("./slotService");
const auditService = require("./auditService");
const notificationService = require("./notificationService");
//create fallowups that belong to the existing appointment
const createFromAppointment = async ({ actor, appointmentId, payload }) => {
  const appointment = await appointmentRepository.findById(appointmentId);
  if (!appointment) throw new HttpError(404, "Appointment not found.");
  //only doctor and admin can create followups.
  const doctorAllowed = actor.role === "doctor" &&
    Number(appointment.doctor?.user?.id) === Number(actor.id);
  if (!doctorAllowed && actor.role !== "admin") throw new HttpError(403, "Access denied.");
//check the existing fallowups
//check whether the fallowup exist for the original appointment
  const existing = await followUpRepository.findByOriginAppointment(appointment.id);
  if (existing && existing.status === "scheduled") {
    throw new HttpError(409, "A follow-up is already scheduled for this visit.");
  }
//here payload is request body data
  if (payload.decline) {
    const row = await followUpRepository.saveNew({
      originAppointment: appointment,
      doctor: appointment.doctor,
      patient: appointment.patient,
      status: "declined",
      reason: payload.reason || null,
    });
    await auditService.appendAudit({
      actorId: actor.id, actorRole: actor.role,
      entity: "FollowUp", entityId: row.id, action: "decline",
      next: { originAppointmentId: appointment.id },
    });
    return { status: "declined", followUp: row };
  }
//if doctor wants to create fallowups,both date and time are required
  const { appointmentDate, appointmentTime, reason } = payload;
  if (!appointmentDate || !appointmentTime) {
    throw new HttpError(400, "Provide appointmentDate and appointmentTime, or decline: true.");
  }
  //check slot avialibility
  //whether doctor has the avialable slot
  await slotService.assertBookable({
    doctorId: appointment.doctor.id,
    date: appointmentDate,
    time: appointmentTime,
    patientId: appointment.patient?.id,
  });
//create new appointment
  const saved = await appointmentRepository.saveNew({
    patient: appointment.patient,
    doctor: appointment.doctor,
    appointmentDate,
    appointmentTime,
    reason: reason || "Follow-up visit",
    status: "scheduled",
    source: "online",
    followUpOfId: appointment.id,
  });
  //create fallowup record
  const row = await followUpRepository.saveNew({
    originAppointment: appointment,
    followUpAppointment: saved,
    doctor: appointment.doctor,
    patient: appointment.patient,
    status: "scheduled",
    reason: reason || null,
  });
  //maintain the history or record  of the logged-in users actions.
  await auditService.appendAudit({
    actorId: actor.id, actorRole: actor.role,
    entity: "FollowUp", entityId: row.id, action: "create",
    next: { appointmentId: saved.id },
  });
  //send notification to the patient about newly scheduled fallow-Up.
  await notificationService.notify({
    userId: saved.patient?.user?.id,
    type: "follow_up_scheduled",
    payload: {
      appointmentId: saved.id,
      doctorName: saved.doctor?.user?.name || "your doctor",
      date: saved.appointmentDate,
      time: String(saved.appointmentTime || "").slice(0, 5),
      //convert the appointment into time format for notification
      //slice(0,5)=>fetch index from 0-4 ..
      //14:30:00 slice return 14:30
    },
  });
  return { status: "scheduled", appointment: saved, followUp: row };
};
//view patient followup
const listMine = async ({ actor }) => {
  const patient = await patientRepository.findByUserId(actor.id);
  if (!patient) throw new HttpError(404, "Patient profile not found.");
  return followUpRepository.listForPatient(patient.id);
};
//view doctor followups
const listForDoctor = async ({ actor }) => {
  const doctor = await require("../repositories/doctorRepository").findByUserId(actor.id);
  if (!doctor) throw new HttpError(404, "Doctor profile not found.");
  return followUpRepository.listForDoctor(doctor.id);
};

module.exports = { createFromAppointment, listMine, listForDoctor };


//consultation -Link to the appointmentId
//FallowUps-originappointment links to the original appointment while fallowUp Appointment is created by
//newly scheduled appointment
//Referal-Link a pateint to the specialist