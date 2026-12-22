// Follow-up linkage between the originating consultation and the booked (or
// declined) follow-on appointment.
const { EntitySchema } = require("typeorm");

class FollowUp {}

const FollowUpSchema = new EntitySchema({
  name: "FollowUp",
  tableName: "follow_ups",
  target: FollowUp,
  columns: {
    id: { primary: true, type: "int", generated: true },
    status: {
      type: "enum",
      enum: ["scheduled", "declined", "completed"],
      default: "scheduled",
    },
    reason: { type: "text", nullable: true },
    createdAt: { name: "created_at", type: "timestamp", createDate: true },
    updatedAt: { name: "updated_at", type: "timestamp", updateDate: true },
  },
  relations: {
    originAppointment: {
      type: "many-to-one",
      target: "Appointment",
      joinColumn: { name: "origin_appointment_id" },
      eager: true,
      onDelete: "CASCADE",
    },
    followUpAppointment: {
      type: "many-to-one",
      target: "Appointment",
      joinColumn: { name: "follow_up_appointment_id" },
      eager: true,
      nullable: true,
      onDelete: "SET NULL",
    },
    doctor: {
      type: "many-to-one",
      target: "Doctor",
      joinColumn: { name: "doctor_id" },
      eager: true,
      onDelete: "CASCADE",
    },
    patient: {
      type: "many-to-one",
      target: "Patient",
      joinColumn: { name: "patient_id" },
      eager: true,
      onDelete: "CASCADE",
    },
  },
  indices: [
    { name: "idx_follow_ups_patient", columns: ["patient"] },
    { name: "idx_follow_ups_doctor", columns: ["doctor"] },
  ],
});

module.exports = { FollowUp, FollowUpSchema };
