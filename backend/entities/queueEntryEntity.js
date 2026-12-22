// One waiting-room position per checked-in appointment, with the staged
// status machine waiting -> called -> in_consultation -> completed | no_show.
const { EntitySchema } = require("typeorm");

class QueueEntry {}

const QueueEntrySchema = new EntitySchema({
  name: "QueueEntry",
  tableName: "queue_entries",
  target: QueueEntry,
  columns: {
    id: { primary: true, type: "int", generated: true },
    tokenNumber: { name: "token_number", type: "int" },
    status: {
      type: "enum",
      enum: ["waiting", "called", "in_consultation", "completed", "no_show"],
      default: "waiting",
    },
    priorityLevel: {
      name: "priority_level",
      type: "enum",
      enum: ["normal", "urgent", "emergency"],
      default: "normal",
    },
    priorityReason: { name: "priority_reason", type: "varchar", length: 255, nullable: true },
    priorityByUserId: { name: "priority_by_user_id", type: "int", nullable: true },
    checkedInAt: { name: "checked_in_at", type: "timestamp", nullable: true },
    calledAt: { name: "called_at", type: "timestamp", nullable: true },
    consultStartedAt: { name: "consult_started_at", type: "timestamp", nullable: true },
    completedAt: { name: "completed_at", type: "timestamp", nullable: true },
    createdAt: { name: "created_at", type: "timestamp", createDate: true },
  },
  relations: {
    queue: {
      type: "many-to-one",
      target: "Queue",
      joinColumn: { name: "queue_id" },
      eager: true,
      onDelete: "CASCADE",
    },
    doctor: {
      type: "many-to-one",
      target: "Doctor",
      joinColumn: { name: "doctor_id" },
      eager: true,
      onDelete: "CASCADE",
    },
    appointment: {
      type: "one-to-one",
      target: "Appointment",
      joinColumn: { name: "appointment_id" },
      eager: true,
      onDelete: "CASCADE",
    },
  },
  indices: [
    { name: "idx_queue_entry_doctor_created", columns: ["doctor", "createdAt"] },
    { name: "idx_queue_entry_status", columns: ["status"] },
  ],
});

module.exports = { QueueEntry, QueueEntrySchema };
