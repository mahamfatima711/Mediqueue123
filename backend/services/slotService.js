// Single conflict authority for booking, rescheduling, and follow-ups. Every
// rejection throws a typed HttpError with its HTTP status so controllers stay
// thin and responses stay uniform.
const { HttpError } = require("../utils/httpError");
const { todayLocal, toMinutes, weekdayOf } = require("../utils/dateUtils");
const doctorRepository = require("../repositories/doctorRepository");
const scheduleRepository = require("../repositories/scheduleRepository");
const appointmentRepository = require("../repositories/appointmentRepository");

const effectiveDuration = (doctor) => {
  const d = Number(doctor?.consultationDurationMinutes);
  return Number.isFinite(d) && d > 0 ? d : 30;
};

const fail = (status, code, message) => {
  const err = new HttpError(status, message, code);
  throw err;
};

// Weekly schedule rows win; doctor availability columns are the fallback.
const windowFor = async (doctor, dateStr) => {
  const rows = await scheduleRepository.schedulesOfDoctor(doctor.id);
  const weekday = weekdayOf(dateStr);
  const match = rows.find((r) => Number(r.weekday) === weekday);
  if (match) return { from: toMinutes(match.fromTime), to: toMinutes(match.toTime) };
  if (doctor.availableFrom && doctor.availableTo) {
    return { from: toMinutes(doctor.availableFrom), to: toMinutes(doctor.availableTo) };
  }
  return null; // no schedule configured: treated as unavailable
};

const assertBookable = async ({
  doctorId, date, time, excludeAppointmentId = null, patientId = null,
}) => {
  const doctor = await doctorRepository.findById(doctorId);
  if (!doctor) fail(404, "SLOT_DOCTOR", "Doctor not found.");
  if (!doctor.isAvailable) fail(409, "SLOT_UNAVAILABLE", "This doctor is not currently accepting appointments.");
  if (!date || !time) fail(400, "SLOT_INPUT", "Date and time are required.");
  if (date < todayLocal()) fail(400, "SLOT_PAST", "Appointment date cannot be in the past.");

  const dur = effectiveDuration(doctor);
  const start = toMinutes(time);

  const window = await windowFor(doctor, date);
  if (!window) fail(409, "SLOT_UNAVAILABLE", "The doctor has no availability configured for that weekday.");
  if (start < window.from || start + dur > window.to) {
    fail(409, "SLOT_UNAVAILABLE", "Requested time is outside the doctor's availability for that day.");
  }

  const leaves = await scheduleRepository.leavesOfDoctor(doctor.id);
  if (leaves.some((l) => date >= l.fromDate && date <= l.toDate)) {
    fail(409, "SLOT_LEAVE", "The doctor is on leave on that date.");
  }

  const blocks = await scheduleRepository.blocksOfDoctorOnDate(doctor.id, date);
  if (blocks.some((b) => start < toMinutes(b.toTime) && start + dur > toMinutes(b.fromTime))) {
    fail(409, "SLOT_BLOCK", "The requested time is blocked in the doctor's schedule.");
  }

  const sameDay = await appointmentRepository.listForDoctorAndDate(doctor.id, date);
  const active = sameDay.filter((a) => a.status !== "cancelled" && a.id !== excludeAppointmentId);

  if (active.some((a) => {
    const s = toMinutes(a.appointmentTime);
    return start < s + effectiveDuration(doctor) && start + dur > s;
  })) {
    fail(409, "SLOT_OVERLAP", "This time overlaps another appointment for the selected doctor.");
  }

  if (patientId && active.some(
    (a) => Number(a.patient?.id) === Number(patientId) && toMinutes(a.appointmentTime) === start
  )) {
    fail(409, "SLOT_DUPLICATE", "You already have an appointment with this doctor at that time.");
  }

  if (active.length >= doctor.maxPatientsPerDay) {
    fail(409, "SLOT_CAPACITY", `Dr. ${doctor.user?.name} is fully booked on ${date}.`);
  }

  return doctor;
};

// Duration-stepped free slots inside the doctor's window for a date.
const availableSlots = async ({ doctorId, date, excludeAppointmentId = null, patientId = null }) => {
  const doctor = await doctorRepository.findById(doctorId);
  if (!doctor) fail(404, "SLOT_DOCTOR", "Doctor not found.");
  if (date < todayLocal()) fail(400, "SLOT_PAST", "Appointment date cannot be in the past.");

  const window = await windowFor(doctor, date);
  if (!window) return { doctor, slots: [] };

  const leaves = await scheduleRepository.leavesOfDoctor(doctor.id);
  if (leaves.some((l) => date >= l.fromDate && date <= l.toDate)) return { doctor, slots: [] };

  const blocks = await scheduleRepository.blocksOfDoctorOnDate(doctor.id, date);
  const sameDay = (await appointmentRepository.listForDoctorAndDate(doctor.id, date))
    .filter((a) => a.status !== "cancelled" && a.id !== excludeAppointmentId);

  const dur = effectiveDuration(doctor);
  const slots = [];
  for (let t = Math.ceil(window.from / dur) * dur; t + dur <= window.to; t += dur) {
    const label = `${String(Math.floor(t / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`;
    const blocked = blocks.some((b) => t < toMinutes(b.toTime) && t + dur > toMinutes(b.fromTime));
    const taken = sameDay.some((a) => {
      const s = toMinutes(a.appointmentTime);
      return t < s + dur && t + dur > s;
    });
    if (!blocked && !taken) slots.push(label);
  }
  return { doctor, slots };
};

module.exports = { assertBookable, availableSlots, effectiveDuration };
