// queues + queue_entries access. Token issuing is transactional: the daily
// queue row is created if absent, then token_counter is atomically incremented
// with a RETURNING update, so concurrent check-ins can never share a token.
const { AppDataSource } = require("../config/database");
const { todayLocal } = require("../utils/dateUtils");

const queueRepo = () => AppDataSource.getRepository("Queue");
const entryRepo = () => AppDataSource.getRepository("QueueEntry");

const findQueue = (doctorId, queueDate) =>
  queueRepo().findOne({ where: { doctor: { id: Number(doctorId) }, queueDate } });

const ensureQueue = async (doctor, queueDate) => {
  const existing = await findQueue(doctor.id, queueDate);
  if (existing) return existing;
  return queueRepo().save(queueRepo().create({ doctor, queueDate, tokenCounter: 0 }));
};

// Atomically reserves the next token number for the doctor's daily queue.
const nextToken = async (doctor, queueDate) => {
  const queue = await ensureQueue(doctor, queueDate);
  const result = await AppDataSource.createQueryBuilder()
    .update("Queue")
    .set({ tokenCounter: () => "token_counter + 1" })
    .where("id = :id", { id: queue.id })
    .returning(["tokenCounter"])
    .execute();
  const raw = result.raw && result.raw[0] ? result.raw[0] : {};
  return { queue, tokenNumber: Number(raw.token_counter ?? raw.tokenCounter ?? queue.tokenCounter) };
};

const saveEntryNew = async (data) => entryRepo().save(entryRepo().create(data));

const saveEntry = (entry) => entryRepo().save(entry);

const findEntryById = (id) => entryRepo().findOne({ where: { id: Number(id) } });

const findEntryForAppointment = (appointmentId) =>
  entryRepo().findOne({ where: { appointment: { id: Number(appointmentId) } } });

const entriesOfDoctorOnDate = (doctorId, queueDate = todayLocal()) =>
  entryRepo().find({
    where: { doctor: { id: Number(doctorId) }, queue: { queueDate } },
    order: { tokenNumber: "ASC" },
  });

const entriesOnDate = (queueDate = todayLocal()) =>
  entryRepo().find({
    where: { queue: { queueDate } },
    order: { tokenNumber: "ASC" },
  });

const entriesOfPatientOnDate = async (patientId, queueDate = todayLocal()) => {
  const all = await entriesOnDate(queueDate);
  return all.filter((e) => Number(e.appointment?.patient?.id) === Number(patientId));
};

const entriesOfDepartmentOnDate = async (departmentId, queueDate = todayLocal()) => {
  const all = await entriesOnDate(queueDate);
  return all.filter((e) => Number(e.appointment?.doctor?.department?.id) === Number(departmentId));
};

const countOnDate = (queueDate = todayLocal()) =>
  entryRepo().count({ where: { queue: { queueDate } } });

const listAll = () => entryRepo().find();

module.exports = {
  findQueue, ensureQueue, nextToken, saveEntryNew, saveEntry, findEntryById,
  findEntryForAppointment, entriesOfDoctorOnDate, entriesOnDate,
  entriesOfPatientOnDate, entriesOfDepartmentOnDate, countOnDate, listAll,
};
