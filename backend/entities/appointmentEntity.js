// A booked visit between one patient and one doctor. Double-booking is
// prevented by slotService plus the doctor/date/time uniqueness of active rows.
const { EntitySchema } = require("typeorm");

class Appointment {}

const AppointmentSchema = new EntitySchema({
  name: "Appointment",
  tableName: "appointments",
  target: Appointment,
  columns: {
    id: { primary: true, type: "int", generated: true },
    appointmentDate: { name: "appointment_date", type: "date" },
    appointmentTime: { name: "appointment_time", type: "time" },
    status: {
      type: "enum",
      enum: ["scheduled", "completed", "cancelled", "no_show"],
      default: "scheduled",
    },
    reason: { type: "text", nullable: true },
    notes: { type: "text", nullable: true },
    source: { type: "enum", enum: ["online", "walk_in"], default: "online" },
    followUpOfId: { name: "follow_up_of_id", type: "int", nullable: true },
    rescheduledAt: { name: "rescheduled_at", type: "timestamp", nullable: true },
    cancelledAt: { name: "cancelled_at", type: "timestamp", nullable: true },
    cancelledByUserId: { name: "cancelled_by_user_id", type: "int", nullable: true },
    cancelReason: { name: "cancel_reason", type: "varchar", length: 255, nullable: true },
    createdAt: { name: "created_at", type: "timestamp", createDate: true },
    updatedAt: { name: "updated_at", type: "timestamp", updateDate: true },
  },
  relations: {
    patient: {
      type: "many-to-one",
      target: "Patient",
      joinColumn: { name: "patient_id" },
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
    queueEntry: { type: "one-to-one", target: "QueueEntry", inverseSide: "appointment" },
    consultation: { type: "one-to-one", target: "Consultation", inverseSide: "appointment" },
    feedback: { type: "one-to-one", target: "Feedback", inverseSide: "appointment" },
  },
  indices: [
    { name: "idx_appointments_doctor_date", columns: ["doctor", "appointmentDate"] },
    { name: "idx_appointments_patient", columns: ["patient"] },
    { name: "idx_appointments_status", columns: ["status"] },
  ],
});

module.exports = { Appointment, AppointmentSchema };
