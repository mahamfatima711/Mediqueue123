// Referrals between doctors/departments with status transitions.
const { HttpError } = require("../utils/httpError");
const doctorRepository = require("../repositories/doctorRepository");
const patientRepository = require("../repositories/patientRepository");
const departmentRepository = require("../repositories/departmentRepository");
const referralRepository = require("../repositories/referralRepository");
const auditService = require("./auditService");

const ownDoctor = (userId) => doctorRepository.findByUserId(userId);

const create = async ({ actor, payload }) => {
  const { patientId, toDoctorId, toDepartmentId, reason, urgency, fromDoctorId } = payload;
  if (!toDoctorId && !toDepartmentId) throw new HttpError(400, "Provide toDoctorId or toDepartmentId.");

  let fromDoctor = null;
  if (actor.role === "doctor") {
    fromDoctor = await ownDoctor(actor.id);
    if (!fromDoctor) throw new HttpError(404, "Doctor profile not found.");
  } else if (fromDoctorId) {
    fromDoctor = await doctorRepository.findById(fromDoctorId);
  }
  if (!fromDoctor) throw new HttpError(400, "A source doctor is required.");

  const patient = await patientRepository.findById(patientId);
  if (!patient) throw new HttpError(404, "Patient not found.");

  let toDoctor = null;
  let toDepartment = null;
  if (toDoctorId) {
    toDoctor = await doctorRepository.findById(toDoctorId);
    if (!toDoctor) throw new HttpError(404, "Target doctor not found.");
  }
  if (toDepartmentId) {
    toDepartment = await departmentRepository.findById(toDepartmentId);
    if (!toDepartment) throw new HttpError(404, "Target department not found.");
  }
//save the referral record
  const saved = await referralRepository.saveNew({
    fromDoctor, toDoctor, toDepartment, patient,
    reason: reason || "Clinical hand-off",
    urgency: ["routine", "urgent"].includes(urgency) ? urgency : "routine",
    status: "open",
  });
  await auditService.appendAudit({
    actorId: actor.id, actorRole: actor.role,
    entity: "Referral", entityId: saved.id, action: "create",
    next: { patientId: patient.id, toDoctorId: toDoctor?.id || null, toDepartmentId: toDepartment?.id || null },
  });
  return saved;
};
//for admin show all the referrals
const list = async ({ actor }) => {
  if (actor.role === "admin") {
    const rows = await referralRepository.listAll();
    return { referrals: rows, outgoing: rows, incoming: [] };
  }
  //for the doctor show only his or her referrals
  if (actor.role === "doctor") {
    const doc = await ownDoctor(actor.id);
    if (!doc) throw new HttpError(404, "Doctor profile not found.");
    const rows = await referralRepository.listAll();
    return {
      referrals: rows,
      outgoing: rows.filter((r) => Number(r.fromDoctor?.id) === Number(doc.id)),
      incoming: rows.filter((r) => Number(r.toDoctor?.id) === Number(doc.id)),
    };
  }
  throw new HttpError(403, "Access denied.");
};
//update status of refferal
const updateStatus = async ({ actor, referralId, status }) => {
  const allowed = ["open", "accepted", "completed", "declined"];
  if (!allowed.includes(status)) throw new HttpError(400, `Status must be one of: ${allowed.join(", ")}`);
  const row = await referralRepository.findById(referralId);
  if (!row) throw new HttpError(404, "Referral not found.");

  if (actor.role === "doctor") {
    const doc = await ownDoctor(actor.id);
    const isTarget = doc && Number(row.toDoctor?.id) === Number(doc.id);
    const isSource = doc && Number(row.fromDoctor?.id) === Number(doc.id);
    if (!isTarget && !isSource) throw new HttpError(403, "You are not a party to this referral.");
    if (isSource && !isTarget && status === "accepted") {
      throw new HttpError(403, "Only the receiving doctor can accept a referral.");
    }
  } else if (actor.role !== "admin") {
    throw new HttpError(403, "Access denied.");
  }

  const prev = auditService.snapshot(row);
  row.status = status;
  const saved = await referralRepository.save(row);
  await auditService.appendAudit({
    actorId: actor.id, actorRole: actor.role,
    entity: "Referral", entityId: saved.id, action: "status",
    prev, next: auditService.snapshot(saved),
  });
  return saved;
};

module.exports = { create, list, updateStatus };
