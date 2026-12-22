// Weekly schedule windows, leave, and schedule-block management. Creating
// leave or a block never auto-cancels appointments: affected future scheduled
// visits are returned as a rescheduling worklist.
const { HttpError } = require("../utils/httpError");
const { todayLocal, toMinutes } = require("../utils/dateUtils");
const doctorRepository = require("../repositories/doctorRepository");
const scheduleRepository = require("../repositories/scheduleRepository");
const appointmentRepository = require("../repositories/appointmentRepository");
const slotService = require("./slotService");
const auditService = require("./auditService");

// doctor self OR admin for any doctor.
const resolveDoctorAccess = async ({ actor, doctorId }) => {
  const doctor = await doctorRepository.findById(doctorId);
  if (!doctor) throw new HttpError(404, "Doctor not found.");
  if (actor.role === "admin") return doctor;
  if (actor.role === "doctor") {
    const own = await doctorRepository.findByUserId(actor.id);
    if (own && Number(own.id) === Number(doctor.id)) return doctor;
  }
  throw new HttpError(403, "You can only manage your own schedule.");
};

const listSchedule = async ({ actor, doctorId }) => {
  const doctor = await resolveDoctorAccess({ actor, doctorId });
  return {
    doctor,
    schedule: await scheduleRepository.schedulesOfDoctor(doctor.id),
    leave: await scheduleRepository.leavesOfDoctor(doctor.id),
    blocks: await scheduleRepository.blocksOfDoctor(doctor.id),
  };
};

const replaceSchedule = async ({ actor, doctorId, windows }) => {
  const doctor = await resolveDoctorAccess({ actor, doctorId });
  const clean = (Array.isArray(windows) ? windows : []).map((w) => ({
    weekday: Number(w.weekday), from: String(w.from), to: String(w.to),
  }));
  for (const w of clean) {
    if (!(w.weekday >= 0 && w.weekday <= 6)) throw new HttpError(400, "weekday must be 0-6.");
    if (toMinutes(w.from) >= toMinutes(w.to)) throw new HttpError(400, "Window start must be before its end.");
  }
  await scheduleRepository.replaceWeekly(doctor, clean);
  const affected = await appointmentRepository.listForDoctor(doctor.id);
  await auditService.appendAudit({
    actorId: actor.id, actorRole: actor.role,
    entity: "DoctorSchedule", entityId: doctor.id, action: "replace",
    next: { windows: clean },
  });
  return {
    schedule: await scheduleRepository.schedulesOfDoctor(doctor.id),
    affectedAppointments: affected.filter((a) => a.status === "scheduled" && a.appointmentDate >= todayLocal())
      .map((a) => ({ id: a.id, appointmentDate: a.appointmentDate, appointmentTime: a.appointmentTime })),
  };
};

const listLeave = async ({ actor, doctorId }) => {
  const doctor = await resolveDoctorAccess({ actor, doctorId });
  return scheduleRepository.leavesOfDoctor(doctor.id);
};

const createLeave = async ({ actor, doctorId, fromDate, toDate, isFullDay = true, reason }) => {
  const doctor = await resolveDoctorAccess({ actor, doctorId });
  if (fromDate > toDate) throw new HttpError(400, "fromDate must not be after toDate.");
  const saved = await scheduleRepository.saveLeaveNew({
    doctor, fromDate, toDate, isFullDay: !!isFullDay, reason: reason || null,
  });
  const future = (await appointmentRepository.listForDoctor(doctor.id))
    .filter((a) => a.status === "scheduled" && a.appointmentDate >= fromDate && a.appointmentDate <= toDate);
  await auditService.appendAudit({
    actorId: actor.id, actorRole: actor.role,
    entity: "DoctorLeave", entityId: saved.id, action: "create",
    reason: reason || null, next: { fromDate, toDate },
  });
  return { leave: saved, affectedAppointments: future.map((a) => ({
    id: a.id, appointmentDate: a.appointmentDate, appointmentTime: a.appointmentTime,
    patientName: a.patient?.user?.name,
  })) };
};

const deleteLeave = async ({ actor, doctorId, leaveId }) => {
  const doctor = await resolveDoctorAccess({ actor, doctorId });
  const row = await scheduleRepository.findLeave(doctor.id, leaveId);
  if (!row) throw new HttpError(404, "Leave entry not found.");
  const rowId = row.id; // capture before remove(): TypeORM clears the PK
  const prev = auditService.snapshot(row);
  await scheduleRepository.removeLeave(row);
  await auditService.appendAudit({
    actorId: actor.id, actorRole: actor.role,
    entity: "DoctorLeave", entityId: rowId, action: "delete", prev,
  });
  return true;
};

const listBlocks = async ({ actor, doctorId }) => {
  const doctor = await resolveDoctorAccess({ actor, doctorId });
  return scheduleRepository.blocksOfDoctor(doctor.id);
};

const createBlock = async ({ actor, doctorId, date, fromTime, toTime, reason }) => {
  const doctor = await resolveDoctorAccess({ actor, doctorId });
  if (toMinutes(fromTime) >= toMinutes(toTime)) throw new HttpError(400, "Block start must be before its end.");
  const saved = await scheduleRepository.saveBlockNew({
    doctor, date, fromTime, toTime, reason: reason || null,
  });
  const dur = slotService.effectiveDuration(doctor);
  const sameDay = await appointmentRepository.listForDoctorAndDate(doctor.id, date);
  const affected = sameDay.filter((a) => {
    const s = toMinutes(a.appointmentTime);
    return a.status === "scheduled" && s < toMinutes(toTime) && s + dur > toMinutes(fromTime);
  });
  await auditService.appendAudit({
    actorId: actor.id, actorRole: actor.role,
    entity: "ScheduleBlock", entityId: saved.id, action: "create",
    reason: reason || null, next: { date, fromTime, toTime },
  });
  return { block: saved, affectedAppointments: affected.map((a) => ({
    id: a.id, appointmentDate: a.appointmentDate, appointmentTime: a.appointmentTime,
    patientName: a.patient?.user?.name,
  })) };
};

const deleteBlock = async ({ actor, doctorId, blockId }) => {
  const doctor = await resolveDoctorAccess({ actor, doctorId });
  const row = await scheduleRepository.findBlock(doctor.id, blockId);
  if (!row) throw new HttpError(404, "Block not found.");
  const rowId = row.id; // capture before remove(): TypeORM clears the PK
  const prev = auditService.snapshot(row);
  await scheduleRepository.removeBlock(row);
  await auditService.appendAudit({
    actorId: actor.id, actorRole: actor.role,
    entity: "ScheduleBlock", entityId: rowId, action: "delete", prev,
  });
  return true;
};

const availableSlots = ({ doctorId, date, excludeAppointmentId }) =>
  slotService.availableSlots({ doctorId, date, excludeAppointmentId });

module.exports = {
  listSchedule, replaceSchedule, listLeave, createLeave, deleteLeave,
  listBlocks, createBlock, deleteBlock, availableSlots,
};
