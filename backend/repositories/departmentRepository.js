// departments + clinics access, including per-department doctor counts.
const { AppDataSource } = require("../config/database");

const deptRepo = () => AppDataSource.getRepository("Department");
const clinicRepo = () => AppDataSource.getRepository("Clinic");

const findByName = (name) => deptRepo().findOne({ where: { name } });

const findById = (id) =>
  deptRepo().findOne({
    where: { id: Number(id) },
    relations: { headDoctor: { user: true } },
  });

const saveNew = async (data) => deptRepo().save(deptRepo().create(data));

const save = (dept) => deptRepo().save(dept);

const remove = (dept) => deptRepo().remove(dept);

const listWithDoctorCounts = async () => {
  const departments = await deptRepo().find({ order: { name: "ASC" } });
  const doctors = await doctorRepoCount();
  return departments.map((department) => ({
    ...department,
    doctorCount: doctors.filter((doc) => Number(doc.department?.id) === Number(department.id)).length,
  }));
};

// Fallback count source kept local to the repository module.
const doctorRepoCount = async () => require("../repositories/doctorRepository").listAll();

const listAll = () => deptRepo().find({ order: { name: "ASC" } });

const clinicsOfDepartment = (departmentId) =>
  clinicRepo().find({
    where: { department: { id: Number(departmentId) } },
    order: { roomIdentifier: "ASC" },
  });

const findClinic = (departmentId, clinicId) =>
  clinicRepo().findOne({
    where: { id: Number(clinicId), department: { id: Number(departmentId) } },
  });

const saveClinicNew = async (data) => clinicRepo().save(clinicRepo().create(data));

const saveClinic = (clinic) => clinicRepo().save(clinic);

const removeClinic = (clinic) => clinicRepo().remove(clinic);

const countAll = () => deptRepo().count();

module.exports = {
  findByName, findById, saveNew, save, remove, listWithDoctorCounts, listAll,
  clinicsOfDepartment, findClinic, saveClinicNew, saveClinic, removeClinic, countAll,
};
