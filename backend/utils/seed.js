// Idempotent bootstrap + legacy migrations for the normalized schema:
// departments from legacy specializations, doctor department links,
// weeklySchedule JSONB -> doctor_schedules rows, legacy queue rows ->
// queues/queue_entries, visit_summaries -> consultations,
// prescription_items -> prescription_medicines with new parents, and
// appointment followUpOfId links -> follow_ups rows.
require("reflect-metadata");
require("dotenv").config();

const bcrypt = require("bcryptjs");
const { AppDataSource } = require("../config/database");
const { todayLocal } = require("./dateUtils");

const DEPARTMENT_NAMES = [
  "General Medicine", "Cardiology", "Pediatrics", "Orthopedics", "Dermatology",
  "Neurology", "Gynecology", "ENT", "Ophthalmology", "Psychiatry",
];

const ensureUser = async (userRepo, { name, email, password, role, phone }) => {
  const existing = await userRepo.findOne({ where: { email } });
  if (existing) {
    if (existing.role !== role) { existing.role = role; return userRepo.save(existing); }
    return existing;
  }
  return userRepo.save(userRepo.create({
    name, email,
    passwordHash: await bcrypt.hash(password, 10),
    role, phone: phone || null,
  }));
};

const run = async () => {
  await AppDataSource.initialize();  const userRepo = AppDataSource.getRepository("User");
  const patientRepo = AppDataSource.getRepository("Patient");
  const doctorRepo = AppDataSource.getRepository("Doctor");
  const receptionistRepo = AppDataSource.getRepository("Receptionist");
  const departmentRepo = AppDataSource.getRepository("Department");
  const scheduleRepo = AppDataSource.getRepository("DoctorSchedule");
  const queueRepo = AppDataSource.getRepository("Queue");
  const entryRepo = AppDataSource.getRepository("QueueEntry");
  const apptRepo = AppDataSource.getRepository("Appointment");
  const consultationRepo = AppDataSource.getRepository("Consultation");
  const rxRepo = AppDataSource.getRepository("Prescription");
  const medRepo = AppDataSource.getRepository("PrescriptionMedicine");
  const followUpRepo = AppDataSource.getRepository("FollowUp");
  const settingsRepo = AppDataSource.getRepository("Settings");

  // ── core accounts ──
  // Demo passwords are re-verified on every seed run: if a documented demo
  // account no longer authenticates with its published password (stale hash
  // from an older bootstrap), the hash is repaired. Real users are untouched.
  const ensureAccount = async ({ name, email, password, role, phone }) => {
    let user = await userRepo.findOne({ where: { email } });
    if (!user) {
      user = await userRepo.save(userRepo.create({
        name, email,
        passwordHash: await bcrypt.hash(password, 10),
        role, phone: phone || null, isActive: true,
      }));
      return user;
    }
    let changed = false;
    if (user.role !== role) { user.role = role; changed = true; }
    if (user.isActive === false) { user.isActive = true; changed = true; }
    if (!(await bcrypt.compare(password, user.passwordHash))) {
      user.passwordHash = await bcrypt.hash(password, 10);
      changed = true;
      console.log(`✓ Repaired demo credentials for ${email}`);
    }
    return changed ? userRepo.save(user) : user;
  };

  await ensureAccount({ name: "System Admin", email: "admin@mediqueue.com", password: "admin123", role: "admin", phone: "0300-0000000" });
  const receptionUser = await ensureAccount({ name: "Front Desk", email: "reception@mediqueue.com", password: "reception123", role: "receptionist", phone: "0300-0000001" });
  if (!(await receptionistRepo.findOne({ where: { user: { id: receptionUser.id } } }))) {
    await receptionistRepo.save(receptionistRepo.create({ user: receptionUser, deskNumber: "D1" }));
  }

  // ── departments (legacy specializations folded in) ──
  const deptByName = {};
  for (const name of DEPARTMENT_NAMES) {
    let dept = await departmentRepo.findOne({ where: { name } });
    if (!dept) dept = await departmentRepo.save(departmentRepo.create({ name }));
    deptByName[name] = dept;
  }
  // Legacy specialization names become departments when missing.
  try {
    const legacy = await AppDataSource.query("SELECT name FROM specializations");
    for (const row of legacy || []) {
      if (!deptByName[row.name]) {
        const dept = await departmentRepo.save(departmentRepo.create({ name: row.name }));
        deptByName[row.name] = dept;
      }
    }
  } catch { /* legacy table may not exist */ }

  // ── demo doctors + weekly schedule rows ──
  const ensureDoctor = async ({ name, email, deptName, license, years, duration, from, to }) => {
    const user = await ensureAccount({ name, email, password: "doctor123", role: "doctor", phone: "0300-1000000" });
    let doctor = await doctorRepo.findOne({ where: { user: { id: user.id } } });
    if (!doctor) {
      doctor = await doctorRepo.save(doctorRepo.create({
        user,
        department: deptByName[deptName] || null,
        licenseNumber: license,
        experienceYears: years,
        consultationFee: 500,
        consultationDurationMinutes: duration,
        availableFrom: from,
        availableTo: to,
        maxPatientsPerDay: 20,
        bio: "Demo doctor seeded for walkthroughs.",
      }));
    } else if (!doctor.department) {
      doctor.department = deptByName[deptName] || null;
      await doctorRepo.save(doctor);
    }
    const existingSchedules = await scheduleRepo.find({ where: { doctor: { id: doctor.id } } });
    if (!existingSchedules.length) {
      for (const weekday of [1, 2, 3, 4, 5, 6]) {
        await scheduleRepo.save(scheduleRepo.create({ doctor, weekday, fromTime: from, toTime: to }));
      }
    }
    return doctor;
  };
  await ensureDoctor({ name: "Sarah Khan", email: "dr.sarah@mediqueue.com", deptName: "Cardiology", license: "CARD-001", years: 8, duration: 30, from: "09:00", to: "17:00" });
  await ensureDoctor({ name: "Ahmed Raza", email: "dr.ahmed@mediqueue.com", deptName: "Pediatrics", license: "PED-002", years: 5, duration: 20, from: "10:00", to: "16:00" });

  // ── migrate doctors' legacy weekly_schedule JSONB into schedule rows ──
  try {
    const legacyRows = await AppDataSource.query("SELECT id, weekly_schedule FROM doctors WHERE weekly_schedule IS NOT NULL");
    for (const row of legacyRows || []) {
      const doctor = await doctorRepo.findOne({ where: { id: row.id } });
      if (!doctor || !Array.isArray(row.weekly_schedule)) continue;
      const existing = await scheduleRepo.find({ where: { doctor: { id: doctor.id } } });
      for (const w of row.weekly_schedule) {
        if (existing.some((s) => Number(s.weekday) === Number(w.weekday))) continue;
        await scheduleRepo.save(scheduleRepo.create({
          doctor, weekday: Number(w.weekday), fromTime: w.from, toTime: w.to,
        }));
      }
    }
  } catch { /* legacy column may not exist */ }

  // ── settings ──
  const ensureSetting = async (key, value) => {
    const row = await settingsRepo.findOne({ where: { key } });
    if (!row) await settingsRepo.save(settingsRepo.create({ key, value }));
  };
  await ensureSetting("reminderLeadMinutes", 24 * 60);
  await ensureSetting("noShowThreshold", 3);

  // ── migrate legacy queue table into queues/queue_entries ──
  try {
    const legacyQueue = await AppDataSource.query("SELECT * FROM queue ORDER BY id");
    for (const row of legacyQueue || []) {
      const appt = await apptRepo.findOne({ where: { id: row.appointment_id } });
      if (!appt) continue;
      if (await entryRepo.findOne({ where: { appointment: { id: appt.id } } })) continue;
      let queue = await queueRepo.findOne({
        where: { doctor: { id: row.doctor_id }, queueDate: row.queue_date },
      });
      if (!queue) {
        queue = await queueRepo.save(queueRepo.create({
          doctor: { id: row.doctor_id }, queueDate: row.queue_date, tokenCounter: 0,
        }));
      }
      await entryRepo.save(entryRepo.create({
        queue,
        doctor: { id: row.doctor_id },
        appointment: appt,
        tokenNumber: row.queue_number,
        status: row.status,
        priorityLevel: row.priority_level || "normal",
        priorityReason: row.priority_reason || null,
        priorityByUserId: row.priority_by_user_id || null,
        checkedInAt: row.checked_in_at, calledAt: row.called_at,
        consultStartedAt: row.consult_started_at, completedAt: row.completed_at,
      }));
      if (row.queue_number > queue.tokenCounter) {
        queue.tokenCounter = row.queue_number;
        await queueRepo.save(queue);
      }
    }
  } catch { /* legacy table may not exist */ }

  // ── migrate visit_summaries -> consultations ──
  try {
    const legacySummaries = await AppDataSource.query("SELECT * FROM visit_summaries");
    for (const row of legacySummaries || []) {
      const appt = await apptRepo.findOne({ where: { id: row.appointment_id } });
      if (!appt) continue;
      if (await consultationRepo.findOne({ where: { appointment: { id: appt.id } } })) continue;
      await consultationRepo.save(consultationRepo.create({
        appointment: appt,
        doctor: { id: row.doctor_id },
        patient: { id: appt.patient?.id },
        symptoms: row.complaint || null,
        observations: row.findings || null,
        diagnosis: row.diagnosis || null,
        summary: row.advice || null,
      }));
    }
  } catch { /* legacy table may not exist */ }

  // ── migrate prescription_items -> prescription + prescription_medicines ──
  try {
    const legacyItems = await AppDataSource.query("SELECT * FROM prescription_items");
    for (const item of legacyItems || []) {
      const consultation = await consultationRepo.findOne({
        where: { appointment: { id: item.visit_summary_id ? (await AppDataSource.query(
          "SELECT appointment_id FROM visit_summaries WHERE id = $1", [item.visit_summary_id]
        ))[0]?.appointment_id : null } },
      });
      if (!consultation) continue;
      let rx = await rxRepo.findOne({ where: { consultation: { id: consultation.id } } });
      if (!rx) {
        rx = await rxRepo.save(rxRepo.create({
          consultation,
          doctor: { id: consultation.doctor?.id },
          patient: { id: consultation.patient?.id },
        }));
      }
      const exists = await medRepo.findOne({ where: { prescription: { id: rx.id } } });
      if (!exists) {
        await medRepo.save(medRepo.create({
          prescription: rx,
          medicineName: item.medicine_name,
          dosage: item.dosage, frequency: item.frequency,
          durationDays: item.duration_days, instructions: item.instructions,
          position: item.position || 0,
        }));
      }
    }
  } catch { /* legacy table may not exist */ }

  // ── appointment followUpOfId -> follow_ups rows ──
  for (const appt of await apptRepo.find()) {
    if (!appt.followUpOfId) continue;
    const origin = await apptRepo.findOne({ where: { id: appt.followUpOfId } });
    if (!origin) continue;
    const existing = await followUpRepo.findOne({ where: { followUpAppointment: { id: appt.id } } });
    if (existing) continue;
    await followUpRepo.save(followUpRepo.create({
      originAppointment: origin,
      followUpAppointment: appt,
      doctor: { id: appt.doctor?.id },
      patient: { id: appt.patient?.id },
      status: appt.status === "completed" ? "completed" : "scheduled",
      reason: appt.reason || "Migrated follow-up",
    }));
  }

  console.log("Seed complete.");
  console.log("  Admin        → admin@mediqueue.com / admin123");
  console.log("  Receptionist → reception@mediqueue.com / reception123");
  console.log("  Doctors      → dr.sarah@mediqueue.com, dr.ahmed@mediqueue.com / doctor123");
  console.log(`  Today        → ${todayLocal()}`);
  process.exit(0);
};

run().catch((err) => {
  console.error("Seed failed:", err.message);
  process.exit(1);
});
