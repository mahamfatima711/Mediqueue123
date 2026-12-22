// One working window per doctor per weekday (weekday: 0=Sunday).
const { EntitySchema } = require("typeorm");

class DoctorSchedule {}

const DoctorScheduleSchema = new EntitySchema({
  name: "DoctorSchedule",
  tableName: "doctor_schedules",
  target: DoctorSchedule,
  columns: {
    id: { primary: true, type: "int", generated: true },
    weekday: { type: "int" },
    fromTime: { name: "from_time", type: "time" },
    toTime: { name: "to_time", type: "time" },
    createdAt: { name: "created_at", type: "timestamp", createDate: true },
  },
  relations: {
    doctor: {
      type: "many-to-one",
      target: "Doctor",
      joinColumn: { name: "doctor_id" },
      eager: true,
      onDelete: "CASCADE",
    },
  },
  uniques: [{ name: "uq_schedule_doctor_weekday", columns: ["doctor", "weekday"] }],
});

module.exports = { DoctorSchedule, DoctorScheduleSchema };
