// Patient feedback: one rating per completed appointment, editable for 7 days,
// with doctor aggregates that never expose respondent identity.
const { HttpError } = require("../utils/httpError");
const appointmentRepository = require("../repositories/appointmentRepository");
const feedbackRepository = require("../repositories/feedbackRepository");
const patientRepository = require("../repositories/patientRepository");
const doctorRepository = require("../repositories/doctorRepository");
const auditService = require("./auditService");

const patientOf = async (actor) => patientRepository.findByUserId(actor.id);

const getForAppointment = async ({ actor, appointmentId }) => {
  const appointment = await appointmentRepository.findById(appointmentId);
  if (!appointment) throw new HttpError(404, "Appointment not found.");
  const patient = await patientOf(actor);
  if (!patient || Number(appointment.patient?.id) !== Number(patient.id)) {
    throw new HttpError(403, "Access denied.");
  }
  return feedbackRepository.findByAppointment(appointment.id);
};
//submit patient feedback
const submit = async ({ actor, appointmentId, rating, comment }) => {
  const appointment = await appointmentRepository.findById(appointmentId);
  if (!appointment) throw new HttpError(404, "Appointment not found.");
  const patient = await patientOf(actor);
  if (!patient || Number(appointment.patient?.id) !== Number(patient.id)) {
    throw new HttpError(403, "You can only rate your own visits.");
  }
  if (appointment.status !== "completed") {
    throw new HttpError(400, "Only completed appointments can be rated.");
  }
  const r = Number(rating);
  if (!Number.isInteger(r) || r < 1 || r > 5) {
    throw new HttpError(400, "Rating must be an integer between 1 and 5.");
  }
  //check feedback already exist and edit if feedback have not passsed 7 days
  const existing = await feedbackRepository.findByAppointment(appointment.id);
  if (existing) {
    const ageDays = (Date.now() - new Date(existing.createdAt).getTime()) / 86400000;//time passed since feedback was originally created..
    if (ageDays > 7) throw new HttpError(403, "The 7-day feedback edit window has closed.");//If more than 7 days have passed since feedback creation, editing is rejected.
    const prev = auditService.snapshot(existing);
    existing.rating = r;
    existing.comment = comment || existing.comment;
    existing.editedAt = new Date();
    const saved = await feedbackRepository.save(existing);
    await auditService.appendAudit({
      actorId: actor.id, actorRole: actor.role,
      entity: "Feedback", entityId: saved.id, action: "edit",
      prev, next: auditService.snapshot(saved),
    });
    return saved;
  }
  const saved = await feedbackRepository.saveNew({ appointment, rating: r, comment: comment || null });
  await auditService.appendAudit({
    actorId: actor.id, actorRole: actor.role,
    entity: "Feedback", entityId: saved.id, action: "create",
    next: auditService.snapshot(saved),
  });
  return saved;
};


//list all feedback submitted by currently logged-in users.
const listMine = async ({ actor }) => {
  const patient = await patientOf(actor);
  if (!patient) return [];
  return feedbackRepository.listForPatient(patient.id);
};
//calculate the rating for one particular doctor
const ratingForDoctor = (doctorId) => feedbackRepository.averageForDoctor(doctorId);
//calculate average ratting for all doctors
const ratingsForAllDoctors = async () => {
  const doctors = await doctorRepository.listAll();
  return Promise.all(doctors.map((d) => feedbackRepository.averageForDoctor(d.id)));
};

// Admin feedback dashboard rows.
const listAllForAdmin = () => feedbackRepository.listAll();

const overallAverage = () => feedbackRepository.averageForAll();

module.exports = {
  getForAppointment, submit, listMine, ratingForDoctor,
  ratingsForAllDoctors, listAllForAdmin, overallAverage,
};
