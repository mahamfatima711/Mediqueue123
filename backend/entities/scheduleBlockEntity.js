// Excluded time range on a concrete date (meeting, procedure, break).
const { EntitySchema } = require("typeorm");

class ScheduleBlock {}

const ScheduleBlockSchema = new EntitySchema({
  name: "ScheduleBlock",
  tableName: "doctor_blocks",
  target: ScheduleBlock,
  columns: {
    id: { primary: true, type: "int", generated: true },
    date: { type: "date" },
    fromTime: { name: "from_time", type: "time" },
    toTime: { name: "to_time", type: "time" },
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
  indices: [{ name: "idx_blocks_doctor_date", columns: ["doctor", "date"] }],
});

module.exports = { ScheduleBlock, ScheduleBlockSchema };
