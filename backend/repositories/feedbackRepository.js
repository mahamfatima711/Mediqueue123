// feedback access with aggregate reads for ratings dashboards.
const { AppDataSource } = require("../config/database");

const repo = () => AppDataSource.getRepository("Feedback");

const findByAppointment = (appointmentId) =>
  repo().findOne({ where: { appointment: { id: Number(appointmentId) } } });

const saveNew = async (data) => repo().save(repo().create(data));

const save = (row) => repo().save(row);

const listAll = () => repo().find({ order: { createdAt: "DESC" } });

const listForPatient = async (patientId) => {
  const rows = await repo().find({ order: { createdAt: "DESC" } });
  return rows.filter((f) => Number(f.appointment?.patient?.id) === Number(patientId));
};

// Aggregate per doctor via QueryBuilder, avoiding loading every row.
const averageForDoctor = async (doctorId) => {
  const row = await repo().createQueryBuilder("f")
    .select("AVG(f.rating)", "average")
    .addSelect("COUNT(*)", "count")
    .innerJoin("f.appointment", "a")
    .innerJoin("a.doctor", "d")
    .where("d.id = :doctorId", { doctorId: Number(doctorId) })
    .getRawOne();
  const count = Number(row?.count || 0);
  return {
    doctorId: Number(doctorId),
    average: count ? Math.round(Number(row.average) * 10) / 10 : null,
    count,
  };
};

const averageForAll = async () => {
  const row = await repo().createQueryBuilder("f")
    .select("AVG(f.rating)", "average")
    .addSelect("COUNT(*)", "count")
    .getRawOne();
  const count = Number(row?.count || 0);
  return { average: count ? Math.round(Number(row.average) * 10) / 10 : null, count };
};

module.exports = { findByAppointment, saveNew, save, listAll, listForPatient, averageForDoctor, averageForAll };
