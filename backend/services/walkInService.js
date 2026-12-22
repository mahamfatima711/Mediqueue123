// Front-desk flows: walk-in registration with token issuance, staff check-in
// of booked patients, and the combined reception dashboard payload.
const { HttpError } = require("../utils/httpError");
const { todayLocal, nowHM } = require("../utils/dateUtils");
const bcrypt = require("bcryptjs");
const userRepository = require("../repositories/userRepository");
const patientRepository = require("../repositories/patientRepository");
const doctorRepository = require("../repositories/doctorRepository");
const departmentRepository = require("../repositories/departmentRepository");
const appointmentRepository = require("../repositories/appointmentRepository");
const scheduleRepository = require("../repositories/scheduleRepository");
const queueRepository = require("../repositories/queueRepository");
const settingsRepository = require("../repositories/settingsRepository");
const queueService = require("./queueService");
const slotService = require("./slotService");
const auditService = require("./auditService");
const notificationService = require("./notificationService");

const resolvePatient = async ({ existingPatientId, newPatient }) => {
  if (existingPatientId) {
    const patient = await patientRepository.findById(existingPatientId);
    if (!patient) throw new HttpError(404, "Existing patient not found.");
    return patient;
  }
  if (newPatient?.name) {
    const email = (newPatient.email || "").trim() || `walkin.${Date.now()}@mediqueue.local`;
    const clash = await userRepository.findByEmail(email);
    if (clash) throw new HttpError(409, "A user with that email already exists.");
    const user = await userRepository.saveNew({
      name: String(newPatient.name).trim(),
      email,
      passwordHash: await bcrypt.hash(`walkin-${Date.now()}`, 10),
      phone: newPatient.phone || null,
      role: "patient",
    });
    return patientRepository.saveNew({ user });
  }
  throw new HttpError(400, "Provide either existingPatientId or newPatient with a name.");
};

const resolveDoctor = async ({ doctorId, departmentId }) => {
  if (doctorId) {
    const doctor = await doctorRepository.findById(doctorId);
    if (!doctor) throw new HttpError(404, "Doctor not found.");
    return doctor;
  }
  if (departmentId) {
    const doctors = await doctorRepository.listByDepartment(departmentId);
    if (!doctors.length) throw new HttpError(400, "That department has no doctors on duty.");
    return doctors[0];
  }
  throw new HttpError(400, "Select a doctor (or a department that has doctors).");
};

const registerWalkIn = async ({ actor, payload }) => {
  const patient = await resolvePatient(payload);
  const doctor = await resolveDoctor(payload);
  const today = todayLocal();

  const leaves = await scheduleRepository.leavesOfDoctor(doctor.id);
  if (leaves.some((l) => today >= l.fromDate && today <= l.toDate)) {
    throw new HttpError(409, `Dr. ${doctor.user?.name} is on leave today.`);
  }
  const activeToday = (await appointmentRepository.listForDoctorAndDate(doctor.id, today))
    .filter((a) => a.status !== "cancelled");
  if (activeToday.length >= doctor.maxPatientsPerDay) {
    throw new HttpError(409, `Dr. ${doctor.user?.name} has reached today's capacity (${doctor.maxPatientsPerDay}).`);
  }

  const appointment = await appointmentRepository.saveNew({
    patient, doctor,
    appointmentDate: today,
    appointmentTime: nowHM(),
    reason: payload.reason || "Walk-in visit",
    status: "scheduled",
    source: "walk_in",
  });
  await auditService.appendAudit({
    actorId: actor.id, actorRole: actor.role,
    entity: "Appointment", entityId: appointment.id, action: "create_walk_in",
    next: auditService.snapshot(appointment),
  });

  const entry = await queueService.issueEntry({ appointment, actor });
  await notificationService.notify({
    userId: patient.user?.id,
    type: "queue_walk_in",
    payload: { appointmentId: appointment.id, tokenNumber: entry.tokenNumber },
  });
  return {
    token: entry.tokenNumber,
    queue: entry,
    appointment,
    patient: { id: patient.id, name: patient.user?.name, phone: patient.user?.phone },
    doctor: { id: doctor.id, name: doctor.user?.name, department: doctor.department?.name },
  };
};

const checkInAppointment = async ({ actor, appointmentId }) => {
  const appointment = await appointmentRepository.findById(appointmentId);
  if (!appointment) throw new HttpError(404, "Appointment not found.");
  if (appointment.status !== "scheduled") {
    throw new HttpError(400, `Only scheduled appointments can check in (status: ${appointment.status}).`);
  }
  const existing = await queueRepository.findEntryForAppointment(appointment.id);
  if (existing) throw new HttpError(409, "Already checked in.");
  const entry = await queueService.issueEntry({ appointment, actor });
  return { token: entry.tokenNumber, queue: entry };
};

// Reception books on behalf of a registered patient; same conflict authority.
const bookForPatient = async ({ actor, payload }) => {
  const patient = await patientRepository.findById(payload.patientId);
  if (!patient) throw new HttpError(404, "Patient not found.");
  const doctor = await slotService.assertBookable({
    doctorId: payload.doctorId,
    date: payload.appointmentDate,
    time: payload.appointmentTime,
    patientId: patient.id,
  });
  const appointment = await appointmentRepository.saveNew({
    patient, doctor,
    appointmentDate: payload.appointmentDate,
    appointmentTime: payload.appointmentTime,
    reason: payload.reason || "Booked at front desk",
    status: "scheduled",
    source: "online",
  });
  await auditService.appendAudit({
    actorId: actor.id, actorRole: actor.role,
    entity: "Appointment", entityId: appointment.id, action: "create_staff_booking",
    next: { patientId: patient.id },
  });
  await notificationService.notify({
    userId: patient.user?.id,
    type: "appointment_booked",
    payload: {
      appointmentId: appointment.id,
      doctorName: doctor.user?.name || "your doctor",
      date: appointment.appointmentDate,
      time: String(appointment.appointmentTime || "").slice(0, 5),
    },
  });
  return appointment;
};

const getDashboard = async () => {
  const today = todayLocal();
  const [appointments, doctors, entries, thresholdRow] = await Promise.all([
    appointmentRepository.listByDate(today),
    doctorRepository.listAll(),
    queueRepository.entriesOnDate(today),
    settingsRepository.get("noShowThreshold"),
  ]);
  const noShowThreshold = Number(thresholdRow?.value) || 3;

  const entryByAppointment = {};
  entries.forEach((e) => { entryByAppointment[e.appointment?.id] = e; });

  const arrivals = appointments.map((a) => {
    const e = entryByAppointment[a.id] || null;
    return {
      id: a.id,
      time: String(a.appointmentTime || "").slice(0, 5),
      status: a.status,
      source: a.source,
      reason: a.reason,
      patientId: a.patient?.id,
      patientName: a.patient?.user?.name,
      patientPhone: a.patient?.user?.phone,
      doctorId: a.doctor?.id,
      doctorName: a.doctor?.user?.name,
      department: a.doctor?.department?.name,
      token: e ? e.tokenNumber : null,
      entryId: e ? e.id : null,
      stage: e ? e.status : null,
      priority: e ? e.priorityLevel : null,
      waitingMinutes: e ? e.waitingMinutes ?? null : null,
    };
  });

  const doctorViews = [];
  for (const doc of doctors) {
    const docEntries = entries.filter((e) => Number(e.doctor?.id) === Number(doc.id));
    const hasArrivals = arrivals.some((a) => a.doctorId === doc.id);
    if (!docEntries.length && !hasArrivals) continue;
    const enriched = await queueService.enrich(queueService.orderByCallOrder(docEntries));
    const count = (s) => docEntries.filter((e) => e.status === s).length;
    const nextWaiting = enriched.find((e) => e.status === "waiting");
    doctorViews.push({
      id: doc.id,
      name: doc.user?.name,
      department: doc.department?.name,
      consultationDurationMinutes: slotService.effectiveDuration(doc),
      nextToken: nextWaiting ? nextWaiting.tokenNumber : null,
      stats: {
        total: docEntries.length,
        waiting: count("waiting"),
        called: count("called"),
        inConsultation: count("in_consultation"),
        completed: count("completed"),
        noShow: count("no_show"),
      },
      queue: enriched.map((e) => ({
        id: e.id,
        tokenNumber: e.tokenNumber,
        status: e.status,
        priorityLevel: e.priorityLevel,
        priorityReason: e.priorityReason,
        patientsAhead: e.patientsAhead,
        waitingMinutes: e.waitingMinutes,
        patientName: e.appointment?.patient?.user?.name,
        patientPhone: e.appointment?.patient?.user?.phone,
        reason: e.appointment?.reason,
      })),
    });
  }

  const allAppointments = await appointmentRepository.listAll();
  const noShowCounts = {};
  allAppointments.forEach((a) => {
    if (a.status === "no_show" && a.patient?.id) {
      noShowCounts[a.patient.id] = (noShowCounts[a.patient.id] || 0) + 1;
    }
  });

  return {
    date: today,
    totals: {
      arrivals: appointments.length,
      scheduled: appointments.filter((a) => a.status === "scheduled").length,
      checkedIn: entries.length,
      waiting: entries.filter((e) => e.status === "waiting").length,
      called: entries.filter((e) => e.status === "called").length,
      inConsultation: entries.filter((e) => e.status === "in_consultation").length,
      completed: entries.filter((e) => e.status === "completed").length,
      noShows: entries.filter((e) => e.status === "no_show").length,
      walkIns: appointments.filter((a) => a.source === "walk_in").length,
    },
    noShowThreshold,
    flaggedPatientIds: Object.entries(noShowCounts)
      .filter(([, n]) => n >= noShowThreshold).map(([pid]) => Number(pid)),
    arrivals,
    doctors: doctorViews,
  };
};

module.exports = { registerWalkIn, checkInAppointment, bookForPatient, getDashboard };
