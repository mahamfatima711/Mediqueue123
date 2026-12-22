// One satisfaction rating per completed appointment.
const { EntitySchema } = require("typeorm");

class Feedback {}

const FeedbackSchema = new EntitySchema({
  name: "Feedback",
  tableName: "feedback",
  target: Feedback,
  columns: {
    id: { primary: true, type: "int", generated: true },
    rating: { type: "int" },
    comment: { type: "text", nullable: true },
    editedAt: { name: "edited_at", type: "timestamp", nullable: true },
    createdAt: { name: "created_at", type: "timestamp", createDate: true },
  },
  relations: {
    appointment: {
      type: "one-to-one",
      target: "Appointment",
      joinColumn: { name: "appointment_id" },
      eager: true,
      onDelete: "CASCADE",
    },
  },
  indices: [{ name: "idx_feedback_created", columns: ["createdAt"] }],
});

module.exports = { Feedback, FeedbackSchema };
