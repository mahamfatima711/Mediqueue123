// One queue per doctor per day. Owns the daily token counter so tokens are
// sequential and race-safe under the transactional counter update.
const { EntitySchema } = require("typeorm");

class Queue {}

const QueueSchema = new EntitySchema({
  name: "Queue",
  tableName: "queues",
  target: Queue,
  columns: {
    id: { primary: true, type: "int", generated: true },
    queueDate: { name: "queue_date", type: "date" },
    tokenCounter: { name: "token_counter", type: "int", default: 0 },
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
    entries: { type: "one-to-many", target: "QueueEntry", inverseSide: "queue" },
  },
  uniques: [{ name: "uq_queue_doctor_date", columns: ["doctor", "queueDate"] }],
});

module.exports = { Queue, QueueSchema };
