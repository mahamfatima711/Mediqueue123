// doctor_schedules / doctor_leave / doctor_blocks access.
const { AppDataSource } = require("../config/database");

const scheduleRepo = () => AppDataSource.getRepository("DoctorSchedule");
const leaveRepo = () => AppDataSource.getRepository("DoctorLeave");
const blockRepo = () => AppDataSource.getRepository("ScheduleBlock");

// ── Weekly schedule windows ──
const schedulesOfDoctor = (doctorId) =>
  scheduleRepo().find({ where: { doctor: { id: Number(doctorId) } }, order: { weekday: "ASC" } });

const findSchedule = (doctorId, weekday) =>
  scheduleRepo().findOne({ where: { doctor: { id: Number(doctorId) }, weekday: Number(weekday) } });

const saveSchedule = (row) => scheduleRepo().save(row);

const saveScheduleNew = async (data) => scheduleRepo().save(scheduleRepo().create(data));

const removeSchedule = (row) => scheduleRepo().remove(row);

const replaceWeekly = async (doctor, windows) => {
  const existing = await schedulesOfDoctor(doctor.id);
  for (const row of existing) await scheduleRepo().remove(row);
  for (const w of windows || []) {
    await scheduleRepo().save(scheduleRepo().create({
      doctor,
      weekday: Number(w.weekday),
      fromTime: w.from,
      toTime: w.to,
    }));
  }
};

// ── Leave ──
const leavesOfDoctor = (doctorId) =>
  leaveRepo().find({ where: { doctor: { id: Number(doctorId) } }, order: { fromDate: "DESC" } });

const findLeave = (doctorId, leaveId) =>
  leaveRepo().findOne({ where: { id: Number(leaveId), doctor: { id: Number(doctorId) } } });

const saveLeaveNew = async (data) => leaveRepo().save(leaveRepo().create(data));

const removeLeave = (row) => leaveRepo().remove(row);

// ── Blocks ──
const blocksOfDoctor = (doctorId) =>
  blockRepo().find({
    where: { doctor: { id: Number(doctorId) } },
    order: { date: "DESC", fromTime: "ASC" },
  });

const blocksOfDoctorOnDate = (doctorId, date) =>
  blockRepo().find({ where: { doctor: { id: Number(doctorId) }, date } });

const findBlock = (doctorId, blockId) =>
  blockRepo().findOne({ where: { id: Number(blockId), doctor: { id: Number(doctorId) } } });

const saveBlockNew = async (data) => blockRepo().save(blockRepo().create(data));

const removeBlock = (row) => blockRepo().remove(row);

module.exports = {
  schedulesOfDoctor, findSchedule, saveSchedule, saveScheduleNew, removeSchedule, replaceWeekly,
  leavesOfDoctor, findLeave, saveLeaveNew, removeLeave,
  blocksOfDoctor, blocksOfDoctorOnDate, findBlock, saveBlockNew, removeBlock,
};
