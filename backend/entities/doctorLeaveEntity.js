// Date-range absence. Booking inside a leave interval is rejected.
const { EntitySchema } = require("typeorm");

class DoctorLeave {}

const DoctorLeaveSchema = new EntitySchema({
  name: "DoctorLeave",
  tableName: "doctor_leave",
  target: DoctorLeave,
  columns: {
    id: { primary: true, type: "int", generated: true },
    fromDate: { name: "from_date", type: "date" },
    toDate: { name: "to_date", type: "date" },
    isFullDay: { name: "is_full_day", type: "boolean", default: true },
    reason: { type: "text", nullable: true },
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
  indices: [{ name: "idx_leave_doctor", columns: ["doctor"] }],
});

module.exports = { DoctorLeave, DoctorLeaveSchema };
