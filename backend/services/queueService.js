// Realtime queue engine: staged monotonic transitions, priority overrides with
// mandatory audited reasons, call-order ranking, waiting estimates, and
// Socket.IO broadcasts on every mutation.
const { HttpError } = require("../utils/httpError");
const { todayLocal } = require("../utils/dateUtils");
const patientRepository = require("../repositories/patientRepository");
const queueRepository = require("../repositories/queueRepository");
const appointmentRepository = require("../repositories/appointmentRepository");
const doctorRepository = require("../repositories/doctorRepository");
const slotService = require("./slotService");
const auditService = require("./auditService");
const notificationService = require("./notificationService");
const socketService = require("./socketService");

const PRIORITY_RANK = { emergency: 0, urgent: 1, normal: 2 };
const STAGES = ["waiting", "called", "in_consultation", "completed", "no_show"];
const TRANSITIONS = {
  waiting: ["called", "in_consultation", "no_show"],
  called: ["in_consultation", "no_show", "completed"],
  in_consultation: ["completed"],
  completed: [],
  no_show: [],
};

const orderByCallOrder = (entries) =>
  [...entries].sort((a, b) =>
    (PRIORITY_RANK[a.priorityLevel ?? "normal"] - PRIORITY_RANK[b.priorityLevel ?? "normal"]) ||
    (a.tokenNumber - b.tokenNumber));

// Attach patientsAhead + waitingMinutes (entries ahead x consultation duration).
const enrich = async (entries) => {
  const durationCache = {};
  for (const id of [...new Set(entries.map((e) => Number(e.doctor?.id)).filter(Boolean))]) {
    const doc = await doctorRepository.findById(id);
    durationCache[id] = slotService.effectiveDuration(doc);
  }
  const byDoctor = {};
  orderByCallOrder(entries).forEach((e) => {
    const key = Number(e.doctor?.id);
    (byDoctor[key] = byDoctor[key] || []).push(e);
  });
  return entries.map((entry) => {
    const ordered = byDoctor[Number(entry.doctor?.id)] || [];
    const idx = ordered.findIndex((e) => e.id === entry.id);
    const ahead = ordered.slice(0, idx).filter((e) =>
      ["waiting", "called", "in_consultation"].includes(e.status));
    const dur = durationCache[Number(entry.doctor?.id)] || 30;
    return {
      ...entry,
      patientsAhead: ahead.length,
      waitingMinutes: ahead.length * dur,
      effectiveDurationMinutes: dur,
    };
  });
};

const broadcastFor = async (entry) => {
  const doctor = entry.doctor || await doctorRepository.findById(entry.doctor.id);
  socketService.emitQueueUpdate({
    doctorId: doctor?.id,
    departmentId: doctor?.department?.id || null,
    summary: { entryId: entry.id, status: entry.status, tokenNumber: entry.tokenNumber },
  });
};

// Reserve the next token and persist the entry. The appointment uniqueness on
// queue_entries makes double check-ins impossible even under races.
const issueEntry = async ({ appointment, actor, priorityLevel = "normal" }) => {
  const doctor = appointment.doctor;
  const queueDate = todayLocal();
  const { queue, tokenNumber } = await queueRepository.nextToken(doctor, queueDate);
  const saved = await queueRepository.saveEntryNew({
    queue, doctor, appointment,
    tokenNumber, status: "waiting",
    priorityLevel,
    checkedInAt: new Date(),
  });
  await auditService.appendAudit({
    actorId: actor?.id, actorRole: actor?.role || "system",
    entity: "QueueEntry", entityId: saved.id, action: "check_in",
    next: auditService.snapshot(saved),
  });
  await notificationService.notify({
    userId: appointment.patient?.user?.id,
    type: "queue_checked_in",
    payload: { appointmentId: appointment.id, tokenNumber },
  });
  await broadcastFor(saved);
  return saved;
};

const checkInAsPatient = async ({ actor, appointmentId }) => {
  const patient = await patientRepository.findByUserId(actor.id);
  if (!patient) throw new HttpError(404, "Patient profile not found.");
  const appointment = await appointmentRepository.findById(appointmentId);
  if (!appointment || Number(appointment.patient?.id) !== Number(patient.id)) {
    throw new HttpError(404, "Appointment not found or not yours.");
  }
  if (appointment.status !== "scheduled") {
    throw new HttpError(400, "Only scheduled appointments can check in.");
  }
  const existing = await queueRepository.findEntryForAppointment(appointment.id);
  if (existing) throw new HttpError(409, "Already checked in for this appointment.");
  return issueEntry({ appointment, actor });
};

const myQueueToday = async ({ actor }) => {
  const patient = await patientRepository.findByUserId(actor.id);
  if (!patient) throw new HttpError(404, "Patient profile not found.");
  const mine = await queueRepository.entriesOfPatientOnDate(patient.id);
  const all = await queueRepository.entriesOnDate();
  const enriched = await enrich(mine.concat(all.filter((e) => !mine.some((m) => m.id === e.id))));
  return enriched.filter((e) => mine.some((m) => m.id === e.id));
};

const canManage = async (actor, entry) => {
  if (["admin", "receptionist"].includes(actor.role)) return true;
  if (actor.role !== "doctor") return false;
  const own = await doctorRepository.findByUserId(actor.id);
  return !!own && Number(own.id) === Number(entry.doctor?.id);
};

const doctorQueueToday = async ({ actor, doctorId, date = todayLocal() }) => {
  if (actor.role === "doctor") {
    const own = await doctorRepository.findByUserId(actor.id);
    if (!own || Number(own.id) !== Number(doctorId)) {
      throw new HttpError(403, "You are not authorized to view this queue.");
    }
  }
  const entries = date === todayLocal()
    ? await queueRepository.entriesOfDoctorOnDate(doctorId, date)
    : (await queueRepository.listAll())
      .filter((e) => e.queue?.queueDate === date && Number(e.doctor?.id) === Number(doctorId));
  const enriched = await enrich(orderByCallOrder(entries));
  const count = (s) => entries.filter((q) => q.status === s).length;
  const nextWaiting = enriched.find((q) => q.status === "waiting");
  const current = enriched.find((q) => q.status === "in_consultation") || null;
  return {
    stats: {
      total: entries.length,
      waiting: count("waiting"),
      called: count("called"),
      inConsultation: count("in_consultation"),
      completed: count("completed"),
      noShow: count("no_show"),
    },
    currentToken: current ? current.tokenNumber : null,
    nextToken: nextWaiting ? nextWaiting.tokenNumber : null,
    queue: enriched,
  };
};

const departmentQueueToday = async ({ departmentId }) => {
  const entries = await queueRepository.entriesOfDepartmentOnDate(departmentId);
  const enriched = await enrich(orderByCallOrder(entries));
  return {
    stats: {
      total: entries.length,
      waiting: entries.filter((e) => e.status === "waiting").length,
      inConsultation: entries.filter((e) => e.status === "in_consultation").length,
      completed: entries.filter((e) => e.status === "completed").length,
    },
    queue: enriched,
  };
};

// Generic monotonic stage transition. "completed" additionally requires a saved
// consultation so a visit can never close without its clinical record.
const advanceStage = async ({ actor, entryId, targetStage, consultationGuard = null }) => {
  if (!STAGES.includes(targetStage)) {
    throw new HttpError(400, `Invalid stage. Must be one of: ${STAGES.join(", ")}`);
  }
  const entry = await queueRepository.findEntryById(entryId);
  if (!entry) throw new HttpError(404, "Queue entry not found.");
  if (!(await canManage(actor, entry))) throw new HttpError(403, "You are not authorized to manage this queue.");
  if (!TRANSITIONS[entry.status]?.includes(targetStage)) {
    throw new HttpError(400, `Illegal transition ${entry.status} → ${targetStage}. Expected: ${(TRANSITIONS[entry.status] || []).join(", ") || "none (final stage)"}`);
  }
  if (targetStage === "completed" && consultationGuard) {
    await consultationGuard(entry.appointment?.id);
  }
  const prev = auditService.snapshot(entry);
  const now = new Date();
  if (targetStage === "called") entry.calledAt = entry.calledAt || now;
  if (targetStage === "in_consultation") entry.consultStartedAt = entry.consultStartedAt || now;
  if (targetStage === "completed") {
    entry.calledAt = entry.calledAt || now;
    entry.consultStartedAt = entry.consultStartedAt || now;
    entry.completedAt = now;
  }
  if (targetStage === "no_show") entry.completedAt = now;
  entry.status = targetStage;
  const saved = await queueRepository.saveEntry(entry);

  if (entry.appointment?.id) {
    const appointment = await appointmentRepository.findById(entry.appointment.id);
    if (appointment) {
      if (targetStage === "completed") appointment.status = "completed";
      if (targetStage === "no_show") appointment.status = "no_show";
      await appointmentRepository.save(appointment);
    }
  }
  await auditService.appendAudit({
    actorId: actor.id, actorRole: actor.role,
    entity: "QueueEntry", entityId: saved.id, action: "stage",
    prev, next: auditService.snapshot(saved),
  });
  if (targetStage === "called") {
    socketService.emitTokenCalled({
      doctorId: entry.doctor?.id,
      tokenNumber: saved.tokenNumber,
      patientUserId: entry.appointment?.patient?.user?.id,
    });
    await notificationService.notify({
      userId: entry.appointment?.patient?.user?.id,
      type: "queue_called",
      payload: { tokenNumber: saved.tokenNumber, doctorName: entry.doctor?.user?.name },
    });
  }
  await broadcastFor(saved);
  return saved;
};

// Emergency/priority override: reception/admin only, reason mandatory, audited.
const promotePriority = async ({ actor, entryId, level, reason }) => {
  if (actor.role === "doctor") throw new HttpError(403, "Priority override is reserved for reception and admin.");
  if (!["normal", "urgent", "emergency"].includes(level)) {
    throw new HttpError(400, "Priority level must be normal, urgent, or emergency.");
  }
  const cleanReason = String(reason || "").trim();
  if (!cleanReason) throw new HttpError(400, "A non-empty reason is required for priority override.");
  const entry = await queueRepository.findEntryById(entryId);
  if (!entry) throw new HttpError(404, "Queue entry not found.");
  const prev = auditService.snapshot(entry);
  entry.priorityLevel = level;
  entry.priorityReason = cleanReason;
  entry.priorityByUserId = actor.id;
  const saved = await queueRepository.saveEntry(entry);
  await auditService.appendAudit({
    actorId: actor.id, actorRole: actor.role,
    entity: "QueueEntry", entityId: saved.id, action: "priority",
    reason: cleanReason, prev, next: auditService.snapshot(saved),
  });
  await broadcastFor(saved);
  return saved;
};

// Reschedule/cancel hook: retire stale tokens without touching finished history.
const invalidateForAppointment = async (appointment, actor) => {
  if (!appointment?.id) return;
  const entry = await queueRepository.findEntryForAppointment(appointment.id);
  if (!entry) return;
  if (["waiting", "called", "in_consultation"].includes(entry.status)) {
    const prev = auditService.snapshot(entry);
    entry.status = "no_show";
    entry.completedAt = new Date();
    const saved = await queueRepository.saveEntry(entry);
    await auditService.appendAudit({
      actorId: actor?.id, actorRole: actor?.role || "system",
      entity: "QueueEntry", entityId: saved.id, action: "invalidate",
      prev, next: auditService.snapshot(saved),
    });
    await broadcastFor(saved);
  }
};

module.exports = {
  STAGES, orderByCallOrder, enrich, issueEntry, checkInAsPatient, myQueueToday,
  doctorQueueToday, departmentQueueToday, advanceStage, promotePriority,
  invalidateForAppointment,
};
