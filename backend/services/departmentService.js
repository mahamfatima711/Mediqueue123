// Department + clinic CRUD and per-department appointment statistics.
const { HttpError } = require("../utils/httpError");
const departmentRepository = require("../repositories/departmentRepository");
const doctorRepository = require("../repositories/doctorRepository");
const appointmentRepository = require("../repositories/appointmentRepository");
const feedbackRepository = require("../repositories/feedbackRepository");
const auditService = require("./auditService");

// Department listing with doctor counts derived from the doctors table.
// Relation-count QueryBuilder helpers are unreliable with EntitySchema
// metadata in this TypeORM build, so counts are computed explicitly.
const listDepartments = async () => {
  const [departments, doctors] = await Promise.all([
    departmentRepository.listAll(),
    doctorRepository.listAll(),
  ]);
  return departments.map((department) => ({
    ...department,
    doctorCount: doctors.filter((doc) => Number(doc.department?.id) === Number(department.id)).length,
  }));
};
//list all doctors whose department id matches with the all department id's
const getDepartment = async (departmentId) => {
  const dept = await departmentRepository.findById(departmentId);
  if (!dept) throw new HttpError(404, "Department not found.");
  const doctors = await doctorRepository.listByDepartment(dept.id);
  //list the doctors whose depId matches with given depId
  return { department: dept, doctors };
};

const createDepartment = async ({ actor, name, description }) => {
  const clash = await departmentRepository.findByName(name);
  if (clash) throw new HttpError(409, "A department with that name already exists.");
  const saved = await departmentRepository.saveNew({ name, description: description || null });

  //description||null =>if description has value then save that value ,if description has no value then makr NULL

  await auditService.appendAudit({
    actorId: actor.id, actorRole: actor.role,
    entity: "Department", entityId: saved.id, action: "create", next: { name },
  });
  //audit maintains the record of the user activities based on the role and action ..
  return saved;
};

const updateDepartment = async ({ actor, departmentId, name, description, headDoctorId }) => {
  const dept = await departmentRepository.findById(departmentId);
  if (!dept) throw new HttpError(404, "Department not found.");
  const prev = auditService.snapshot(dept);
  if (name !== undefined) dept.name = name;
  if (description !== undefined) dept.description = description;
  if (headDoctorId !== undefined) {
    if (!headDoctorId) dept.headDoctor = null;
    else {
      const doc = await doctorRepository.findById(headDoctorId);
      if (!doc) throw new HttpError(404, "Head doctor not found.");j
      dept.headDoctor = doc;
    }
  }
  const saved = await departmentRepository.save(dept);
  await auditService.appendAudit({
    actorId: actor.id, actorRole: actor.role,
    entity: "Department", entityId: saved.id, action: "update",
    prev, next: auditService.snapshot(saved),
  });
  return saved;
};

const deleteDepartment = async ({ actor, departmentId }) => {
  const dept = await departmentRepository.findById(departmentId);
  if (!dept) throw new HttpError(404, "Department not found.");
  const deptId = dept.id; // capture before remove(): TypeORM clears the PK
  const prev = auditService.snapshot(dept);
  await departmentRepository.remove(dept); // doctor FKs clear via SET NULL
  await auditService.appendAudit({
    actorId: actor.id, actorRole: actor.role,
    entity: "Department", entityId: deptId, action: "delete", prev,
  });
  return true;
};

const listClinics = async (departmentId) => {
  const dept = await departmentRepository.findById(departmentId);
  if (!dept) throw new HttpError(404, "Department not found.");
  return departmentRepository.clinicsOfDepartment(dept.id);
};

const createClinic = async ({ actor, departmentId, roomIdentifier, location }) => {
  const dept = await departmentRepository.findById(departmentId);
  if (!dept) throw new HttpError(404, "Department not found.");
  const existing = await departmentRepository.clinicsOfDepartment(dept.id);
  if (existing.some((c) => c.roomIdentifier === roomIdentifier)) {
    throw new HttpError(409, "That room identifier already exists in this department.");
  }
  const saved = await departmentRepository.saveClinicNew({
    department: dept, roomIdentifier, location: location || null,
  });
  await auditService.appendAudit({
    actorId: actor.id, actorRole: actor.role,
    entity: "Clinic", entityId: saved.id, action: "create", next: { roomIdentifier },
  });
  return saved;
};

const updateClinic = async ({ actor, departmentId, clinicId, roomIdentifier, location }) => {
  const clinic = await departmentRepository.findClinic(departmentId, clinicId);
  if (!clinic) throw new HttpError(404, "Clinic not found.");
  const prev = auditService.snapshot(clinic);
  if (roomIdentifier !== undefined) clinic.roomIdentifier = roomIdentifier;
  if (location !== undefined) clinic.location = location;
  const saved = await departmentRepository.saveClinic(clinic);
  await auditService.appendAudit({
    actorId: actor.id, actorRole: actor.role,
    entity: "Clinic", entityId: saved.id, action: "update", prev, next: auditService.snapshot(saved),
  });
  return saved;
};

const deleteClinic = async ({ actor, departmentId, clinicId }) => {
  const clinic = await departmentRepository.findClinic(departmentId, clinicId);
  if (!clinic) throw new HttpError(404, "Clinic not found.");
  const clinicIdValue = clinic.id; // capture before remove()
  const prev = auditService.snapshot(clinic);
  await departmentRepository.removeClinic(clinic);
  await auditService.appendAudit({
    actorId: actor.id, actorRole: actor.role,
    entity: "Clinic", entityId: clinicIdValue, action: "delete", prev,
  });
  return true;
};

// Department appointment statistics for the admin analytics tab.
const departmentStats = async (departmentId) => {
  const dept = await departmentRepository.findById(departmentId);
  if (!dept) throw new HttpError(404, "Department not found.");
  const doctors = await doctorRepository.listByDepartment(dept.id);
  const ids = new Set(doctors.map((d) => Number(d.id)));//here set aviod the redandancy or duplication
  const all = await appointmentRepository.listAll();
  const scoped = all.filter((a) => ids.has(Number(a.doctor?.id)));
  const today = require("../utils/dateUtils").todayLocal();
  const todays = scoped.filter((a) => a.appointmentDate === today);
  const ratings = await Promise.all(doctors.map((d) => feedbackRepository.averageForDoctor(d.id)));//execute the independent task concurrently instead of waiting for each task one by one.
  const rated = ratings.filter((r) => r.count > 0);
  return {
    departmentId: dept.id,
    name: dept.name,
    doctorCount: doctors.length,
    appointments: {
      total: scoped.length,
      completed: scoped.filter((a) => a.status === "completed").length,
      cancelled: scoped.filter((a) => a.status === "cancelled").length,
      noShows: scoped.filter((a) => a.status === "no_show").length,
      today: todays.length,
      todayCompleted: todays.filter((a) => a.status === "completed").length,
    },
    feedback: rated.length
      ? { average: Math.round((rated.reduce((s, r) => s + r.average, 0) / rated.length) * 10) / 10, responses: rated.reduce((s, r) => s + r.count, 0) }
      : { average: null, responses: 0 },
  };
};

module.exports = {
  listDepartments, getDepartment, createDepartment, updateDepartment, deleteDepartment,
  listClinics, createClinic, updateClinic, deleteClinic, departmentStats,
};
