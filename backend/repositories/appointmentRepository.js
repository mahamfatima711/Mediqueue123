// appointments access: ownership-filtered reads and slot-conflict reads.
const { AppDataSource } = require("../config/database");

const repo = () => AppDataSource.getRepository("Appointment");

const findById = (id) => repo().findOne({ where: { id: Number(id) } });

const saveNew = async (data) => repo().save(repo().create(data));

const save = (appointment) => repo().save(appointment);

const listForPatient = (patientId) =>
  repo().find({
    where: { patient: { id: Number(patientId) } },
    order: { appointmentDate: "DESC", appointmentTime: "DESC" },
  });

const listForDoctor = (doctorId) =>
  repo().find({
    where: { doctor: { id: Number(doctorId) } },
    order: { appointmentDate: "DESC", appointmentTime: "ASC" },
  });

const listForDoctorAndDate = (doctorId, date) =>
  repo().find({ where: { doctor: { id: Number(doctorId) }, appointmentDate: date } });

const listByDate = (date) =>
  repo().find({
    where: { appointmentDate: date },
    order: { appointmentTime: "ASC" },
  });

const listBetweenPatientAndDoctor = (patientId, doctorId) =>
  repo().find({
    where: { patient: { id: Number(patientId) }, doctor: { id: Number(doctorId) } },
    order: { appointmentDate: "DESC", appointmentTime: "ASC" },
  });

const listPaged = ({ status, doctorId, patientId, date, search, skip, limit }) => {
  const qb = repo().createQueryBuilder("a")
    .leftJoinAndSelect("a.patient", "ap")
    .leftJoinAndSelect("ap.user", "apu")
    .leftJoinAndSelect("a.doctor", "ad")
    .leftJoinAndSelect("ad.user", "adu")
    .leftJoinAndSelect("ad.department", "add");
  if (status) qb.andWhere("a.status = :status", { status });
  if (doctorId) qb.andWhere("ad.id = :doctorId", { doctorId: Number(doctorId) });
  if (patientId) qb.andWhere("ap.id = :patientId", { patientId: Number(patientId) });
  if (date) qb.andWhere("a.appointmentDate = :date", { date });
  if (search) qb.andWhere("apu.name ILIKE :s", { s: `%${search}%` });
  qb.orderBy("a.appointmentDate", "DESC").addOrderBy("a.appointmentTime", "ASC")
    .skip(skip).take(limit);
  return qb.getManyAndCount();
};

const listAll = () => repo().find();

const countByStatus = (status) => repo().count({ where: { status } });

const countAll = () => repo().count();

const countOnDate = (date) => repo().count({ where: { appointmentDate: date } });

module.exports = {
  findById, saveNew, save, listForPatient, listForDoctor, listForDoctorAndDate,
  listByDate, listBetweenPatientAndDoctor, listPaged, listAll,
  countByStatus, countAll, countOnDate,
};
