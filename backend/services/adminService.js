  // Admin operations: user management, account creation per role, hospital
// settings, system stats, and audit queries.
const bcrypt = require("bcryptjs");
const { HttpError } = require("../utils/httpError");
const { todayLocal } = require("../utils/dateUtils");
const userRepository = require("../repositories/userRepository");
const patientRepository = require("../repositories/patientRepository");
const doctorRepository = require("../repositories/doctorRepository");
const departmentRepository = require("../repositories/departmentRepository");
const appointmentRepository = require("../repositories/appointmentRepository");
const queueRepository = require("../repositories/queueRepository");
const auditRepository = require("../repositories/auditRepository");
const settingsRepository = require("../repositories/settingsRepository");
const doctorService = require("./doctorService");
const patientService = require("./patientService");
const auditService = require("./auditService");

const SETTING_KEYS = ["reminderLeadMinutes", "noShowThreshold"];

const listUsers = ({ role, search, page }) => userRepository.listPaged({ role, search, ...page });

const toggleUserStatus = async ({ actor, userId }) => {
  const user = await userRepository.findById(userId);
  if (!user) throw new HttpError(404, "User not found.");
  if (user.id === actor.id) throw new HttpError(400, "Cannot deactivate your own account.");
  user.isActive = !user.isActive;
  const saved = await userRepository.save(user);
  await auditService.appendAudit({
    actorId: actor.id, actorRole: actor.role,
    entity: "User", entityId: saved.id, action: saved.isActive ? "activate" : "deactivate",
    next: { isActive: saved.isActive },
  });
  return { id: saved.id, name: saved.name, email: saved.email, role: saved.role, isActive: saved.isActive };
};

const changeUserRole = async ({ actor, userId, role }) => {
  const allowed = ["patient", "doctor", "receptionist", "admin"];
  if (!allowed.includes(role)) throw new HttpError(400, `Role must be one of: ${allowed.join(", ")}`);
  const user = await userRepository.findById(userId);
  if (!user) throw new HttpError(404, "User not found.");
  if (user.id === actor.id) throw new HttpError(400, "You cannot change your own role.");
  const prevRole = user.role;
  user.role = role;
  const saved = await userRepository.save(user);
  if (role === "doctor" && !(await doctorRepository.findByUserId(user.id))) {
    await doctorRepository.saveNew({ user: saved });
  }
  if (role === "patient" && !(await patientRepository.findByUserId(user.id))) {
    await patientRepository.saveNew({ user: saved });
  }
  await auditService.appendAudit({
    actorId: actor.id, actorRole: actor.role,
    entity: "User", entityId: saved.id, action: "role_change",
    prev: { role: prevRole }, next: { role },
  });
  return { id: saved.id, name: saved.name, role: saved.role };
};

const createReceptionist = async ({ actor, name, email, password, phone }) => {
  const clash = await userRepository.findByEmail(email);
  if (clash) throw new HttpError(409, "Email already registered.");
  const user = await userRepository.saveNew({
    name, email,
    passwordHash: await bcrypt.hash(password, 10),
    phone: phone || null,
    role: "receptionist",
  });
  await createReceptionistProfile(user);
  await auditService.appendAudit({
    actorId: actor.id, actorRole: actor.role,
    entity: "User", entityId: user.id, action: "create_receptionist",
    next: { email },
  });
  return user;
};

// Admin-issued credential reset (e.g. handing a walk-in patient their login).
const resetUserPassword = async ({ actor, userId, newPassword }) => {
  const user = await userRepository.findById(userId);
  if (!user) throw new HttpError(404, "User not found.");
  if (String(newPassword || "").length < 6) {
    throw new HttpError(400, "New password must be at least 6 characters.");
  }
  user.passwordHash = await bcrypt.hash(newPassword, 10);
  user.isActive = true;
  const saved = await userRepository.save(user);
  await auditService.appendAudit({
    actorId: actor.id, actorRole: actor.role,
    entity: "User", entityId: saved.id, action: "password_reset",
    next: { email: saved.email },
  });
  return { id: saved.id, name: saved.name, email: saved.email, role: saved.role };
};

const createReceptionistProfile = async (user) => {
  const { AppDataSource } = require("../config/database");
  const repo = AppDataSource.getRepository("Receptionist");
  await repo.save(repo.create({ user }));
};

const createDoctorAccount = (args) => doctorService.createDoctorAccount(args);
const createPatientAccount = (args) => patientService.createPatientByStaff(args);

const getStats = async () => {
  const [
    patients, doctors, admins, receptionists,
    totalAppointments, scheduled, completed, cancelled, noShows,
    todayAppointments, todayQueue,
  ] = await Promise.all([
    userRepository.countByRole("patient"),
    userRepository.countByRole("doctor"),
    userRepository.countByRole("admin"),
    userRepository.countByRole("receptionist"),
    appointmentRepository.countAll(),
    appointmentRepository.countByStatus("scheduled"),
    appointmentRepository.countByStatus("completed"),
    appointmentRepository.countByStatus("cancelled"),
    appointmentRepository.countByStatus("no_show"),
    appointmentRepository.countOnDate(todayLocal()),
    queueRepository.countOnDate(todayLocal()),
  ]);
  const entries = await queueRepository.entriesOnDate();
  return {
    users: { patients, doctors, admins, receptionists },
    departments: await departmentRepository.countAll(),
    appointments: { total: totalAppointments, scheduled, completed, cancelled, noShows, today: todayAppointments },
    todayQueue: {
      total: todayQueue,
      waiting: entries.filter((e) => e.status === "waiting").length,
      inConsultation: entries.filter((e) => e.status === "in_consultation").length,
      completed: entries.filter((e) => e.status === "completed").length,
      noShows: entries.filter((e) => e.status === "no_show").length,
    },
  };
};

const getSettings = () => settingsRepository.all();

const updateSetting = async ({ actor, key, value }) => {
  if (!SETTING_KEYS.includes(key)) {
    throw new HttpError(400, `Unknown setting. Known keys: ${SETTING_KEYS.join(", ")}`);
  }
  const numeric = Number(value);
  if (!Number.isFinite(numeric) || numeric < 0) {
    throw new HttpError(400, "Setting value must be a non-negative number.");
  }
  const prevRow = await settingsRepository.get(key);
  const saved = await settingsRepository.set(key, numeric);
  await auditService.appendAudit({
    actorId: actor.id, actorRole: actor.role,
    entity: "Settings", entityId: 0, action: "update",
    prev: prevRow ? { key, value: prevRow.value } : null,
    next: { key, value: numeric },
  });
  return saved;
};

const listAudit = ({ query, page }) => auditRepository.listFiltered({ ...query, ...page });

module.exports = {
  listUsers, toggleUserStatus, changeUserRole, resetUserPassword,
  createReceptionist, createDoctorAccount, createPatientAccount,
  getStats, getSettings, updateSetting, listAudit,
};
