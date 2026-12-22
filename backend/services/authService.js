// Registration, login, session, password change, and basic profile updates.
const bcrypt = require("bcryptjs");
const { HttpError } = require("../utils/httpError");
const { signToken } = require("../utils/tokenUtils");
const userRepository = require("../repositories/userRepository");
const patientRepository = require("../repositories/patientRepository");
const auditService = require("./auditService");

const publicUser = (u) => ({
  id: u.id, name: u.name, email: u.email, role: u.role,
  phone: u.phone, isActive: u.isActive, createdAt: u.createdAt,
});

const registerPatient = async ({ name, email, password, phone }) => {
  const existing = await userRepository.findByEmail(email);
  if (existing) throw new HttpError(409, "Email already registered.");
  const user = await userRepository.saveNew({
    name, email,
    passwordHash: await bcrypt.hash(password, 10),
    phone: phone || null,
    role: "patient",
  });
  const patient = await patientRepository.saveNew({ user });
  await auditService.appendAudit({
    actorId: user.id, actorRole: user.role,
    entity: "User", entityId: user.id, action: "register", next: { role: "patient" },
  });
  return { token: signToken(user), user: publicUser(user), patient };
};

const login = async ({ email, password }) => {
  const user = await userRepository.findByEmail(email);
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    throw new HttpError(401, "Invalid email or password.");
  }
  if (!user.isActive) throw new HttpError(403, "Account deactivated. Contact support.");
  return { token: signToken(user), user: publicUser(user) };
};

const me = async (userId) => {
  const user = await userRepository.findById(userId);
  if (!user) throw new HttpError(404, "User not found.");
  return publicUser(user);
};

const changePassword = async ({ userId, currentPassword, newPassword }) => {
  const user = await userRepository.findById(userId);
  if (!user) throw new HttpError(404, "User not found.");
  if (!(await bcrypt.compare(currentPassword, user.passwordHash))) {
    throw new HttpError(401, "Current password is incorrect.");
  }
  user.passwordHash = await bcrypt.hash(newPassword, 10);
  await userRepository.save(user);
  await auditService.appendAudit({
    actorId: user.id, actorRole: user.role,
    entity: "User", entityId: user.id, action: "password_change",
  });
  return true;
};

const updateAccount = async ({ userId, name, phone }) => {
  const user = await userRepository.findById(userId);
  if (!user) throw new HttpError(404, "User not found.");
  if (name !== undefined && name !== "") user.name = name;
  if (phone !== undefined) user.phone = phone || null;
  const saved = await userRepository.save(user);
  await auditService.appendAudit({
    actorId: user.id, actorRole: user.role,
    entity: "User", entityId: user.id, action: "profile_update", next: { name: saved.name },
  });
  return publicUser(saved);
};

module.exports = { registerPatient, login, me, changePassword, updateAccount, publicUser };
