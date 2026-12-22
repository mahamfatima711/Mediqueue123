// Doctor profiles: public directory with ratings, self-service profile and
// weekly schedule, admin management, and personal workload analytics.
const { HttpError } = require("../utils/httpError");
const bcrypt = require("bcryptjs");
const userRepository = require("../repositories/userRepository");
const doctorRepository = require("../repositories/doctorRepository");
const departmentRepository = require("../repositories/departmentRepository");
const scheduleRepository = require("../repositories/scheduleRepository");
const appointmentRepository = require("../repositories/appointmentRepository");
const feedbackRepository = require("../repositories/feedbackRepository");
const auditService = require("./auditService");

const attachRating = async (doctor) => ({
  ...doctor,
  rating: await feedbackRepository.averageForDoctor(doctor.id),
});

const listDirectory = async ({ departmentId } = {}) => {
  const doctors = departmentId
    ? await doctorRepository.listByDepartment(departmentId)
    : await doctorRepository.listAll();
  return Promise.all(doctors.map(attachRating));
};

const getDoctor = async (doctorId) => {
  const doctor = await doctorRepository.findById(doctorId);
  if (!doctor) throw new HttpError(404, "Doctor not found.");
  return attachRating(doctor);
};

const requireOwnDoctor = async (userId) => {
  const doctor = await doctorRepository.findByUserId(userId);
  if (!doctor) throw new HttpError(404, "Doctor profile not found.");
  return doctor;
};

const myProfile = async (userId) => {
  const doctor = await requireOwnDoctor(userId);
  return { doctor, schedule: await scheduleRepository.schedulesOfDoctor(doctor.id) };
};

const updateMyProfile = async ({ userId, patch }) => {
  const doctor = await requireOwnDoctor(userId);
  const prev = auditService.snapshot(doctor);
  const fields = ["bio", "licenseNumber", "experienceYears", "consultationFee",
    "availableFrom", "availableTo", "maxPatientsPerDay", "isAvailable"];
  fields.forEach((f) => { if (patch[f] !== undefined) doctor[f] = patch[f]; });
  if (patch.consultationDurationMinutes !== undefined) {
    const d = Number(patch.consultationDurationMinutes);
    if (!Number.isInteger(d) || d <= 0) throw new HttpError(400, "Consultation duration must be a positive whole number of minutes.");
    doctor.consultationDurationMinutes = d;
  }
  if (patch.departmentId) {
    const dept = await departmentRepository.findById(patch.departmentId);
    if (!dept) throw new HttpError(404, "Department not found.");
    doctor.department = dept;
  }
  if (Array.isArray(patch.weeklySchedule)) {
    await scheduleRepository.replaceWeekly(doctor, patch.weeklySchedule);
  }
  const saved = await doctorRepository.save(doctor);
  if (patch.name || patch.phone !== undefined) {
    const user = await userRepository.findById(userId);
    if (patch.name) user.name = patch.name;
    if (patch.phone !== undefined) user.phone = patch.phone || null;
    saved.user = await userRepository.save(user);
  }
  await auditService.appendAudit({
    actorId: userId, actorRole: "doctor",
    entity: "Doctor", entityId: saved.id, action: "update",
    prev, next: auditService.snapshot(saved),
  });
  return saved;
};

const myAppointments = async (userId) => {
  const doctor = await requireOwnDoctor(userId);
  return appointmentRepository.listForDoctor(doctor.id);
};

// Doctor-scoped workload stats computed from their own appointments.
const myWorkload = async (userId) => {
  const doctor = await requireOwnDoctor(userId);
  const rows = await appointmentRepository.listForDoctor(doctor.id);
  const today = require("../utils/dateUtils").todayLocal();
  const mine = rows.filter((a) => a.appointmentDate === today);
  const count = (s) => mine.filter((a) => a.status === s).length;
  return {
    doctorId: doctor.id,
    today: {
      total: mine.length,
      scheduled: count("scheduled"),
      completed: count("completed"),
      cancelled: count("cancelled"),
      noShows: count("no_show"),
    },
    allTime: {
      total: rows.length,
      completed: rows.filter((a) => a.status === "completed").length,
      noShows: rows.filter((a) => a.status === "no_show").length,
    },
    rating: await feedbackRepository.averageForDoctor(doctor.id),
  };
};

const buildDoctorEntity = async ({ departmentId, ...fields }) => {
  let department = null;
  if (departmentId) {
    department = await departmentRepository.findById(departmentId);
    if (!department) throw new HttpError(404, "Department not found.");
  }
  return {
    department,
    licenseNumber: fields.licenseNumber || null,
    experienceYears: fields.experienceYears || 0,
    consultationFee: fields.consultationFee || 0,
    bio: fields.bio || null,
    availableFrom: fields.availableFrom || null,
    availableTo: fields.availableTo || null,
    maxPatientsPerDay: fields.maxPatientsPerDay || 20,
    consultationDurationMinutes: fields.consultationDurationMinutes || 30,
    isAvailable: fields.isAvailable === undefined ? true : !!fields.isAvailable,
  };
};

const createDoctorAccount = async ({ actor, name, email, password, phone, weeklySchedule, ...fields }) => {
  const clash = await userRepository.findByEmail(email);
  if (clash) throw new HttpError(409, "Email already registered.");
  const user = await userRepository.saveNew({
    name, email,
    passwordHash: await bcrypt.hash(password, 10),
    phone: phone || null,
    role: "doctor",
  });
  const doctor = await doctorRepository.saveNew({
    user,
    ...(await buildDoctorEntity({ departmentId: fields.departmentId, ...fields })),
  });
  if (Array.isArray(weeklySchedule) && weeklySchedule.length) {
    await scheduleRepository.replaceWeekly(doctor, weeklySchedule);
  }
  await auditService.appendAudit({
    actorId: actor.id, actorRole: actor.role,
    entity: "Doctor", entityId: doctor.id, action: "create",
    next: { email, departmentId: fields.departmentId || null },
  });
  return doctor;
};

// Admin attach: turn an existing user row into a doctor profile.
const createDoctorProfileForUser = async ({ actor, userId, ...fields }) => {
  const user = await userRepository.findById(userId);
  if (!user) throw new HttpError(404, "User not found.");
  const existing = await doctorRepository.findByUserId(user.id);
  if (existing) throw new HttpError(409, "Doctor profile already exists for this user.");
  user.role = "doctor";
  await userRepository.save(user);
  const doctor = await doctorRepository.saveNew({
    user,
    ...(await buildDoctorEntity(fields)),
  });
  if (Array.isArray(fields.weeklySchedule) && fields.weeklySchedule.length) {
    await scheduleRepository.replaceWeekly(doctor, fields.weeklySchedule);
  }
  await auditService.appendAudit({
    actorId: actor.id, actorRole: actor.role,
    entity: "Doctor", entityId: doctor.id, action: "create",
    next: { userId: user.id, role: "doctor" },
  });
  return doctor;
};

const updateDoctorAsAdmin = async ({ actor, doctorId, patch }) => {
  const doctor = await doctorRepository.findById(doctorId);
  if (!doctor) throw new HttpError(404, "Doctor not found.");
  const prev = auditService.snapshot(doctor);
  const fields = ["bio", "licenseNumber", "experienceYears", "consultationFee",
    "availableFrom", "availableTo", "maxPatientsPerDay", "consultationDurationMinutes", "isAvailable"];
  fields.forEach((f) => { if (patch[f] !== undefined) doctor[f] = patch[f]; });
  if (patch.departmentId !== undefined) {
    doctor.department = patch.departmentId
      ? await departmentRepository.findById(patch.departmentId)
      : null;
  }
  if (Array.isArray(patch.weeklySchedule)) {
    await scheduleRepository.replaceWeekly(doctor, patch.weeklySchedule);
  }
  const saved = await doctorRepository.save(doctor);
  await auditService.appendAudit({
    actorId: actor.id, actorRole: actor.role,
    entity: "Doctor", entityId: saved.id, action: "update",
    prev, next: auditService.snapshot(saved),
  });
  return saved;
};

module.exports = {
  listDirectory, getDoctor, requireOwnDoctor, myProfile, updateMyProfile,
  myAppointments, myWorkload, createDoctorAccount, createDoctorProfileForUser, updateDoctorAsAdmin,
};
