// Clinical record for one appointment: symptoms, observations, diagnosis,
// and visit summary, authored and approved by the treating doctor only.
const { EntitySchema } = require("typeorm");

class Consultation {}

const ConsultationSchema = new EntitySchema({
  name: "Consultation",
  tableName: "consultations",
  target: Consultation,
  columns: {
    id: { primary: true, type: "int", generated: true },
    symptoms: { type: "text", nullable: true },
    observations: { type: "text", nullable: true },
    diagnosis: { type: "text", nullable: true },
    summary: { type: "text", nullable: true },
    completedAt: { name: "completed_at", type: "timestamp", nullable: true },
    createdAt: { name: "created_at", type: "timestamp", createDate: true },
    updatedAt: { name: "updated_at", type: "timestamp", updateDate: true },
  },
  relations: {
    appointment: {
      type: "one-to-one",
      target: "Appointment",
      joinColumn: { name: "appointment_id" },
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
    patient: {
      type: "many-to-one",
      target: "Patient",
      joinColumn: { name: "patient_id" },
      eager: true,
      onDelete: "CASCADE",
    },
    prescription: { type: "one-to-one", target: "Prescription", inverseSide: "consultation" },
  },
  indices: [
    { name: "idx_consultations_doctor", columns: ["doctor"] },
    { name: "idx_consultations_patient", columns: ["patient"] },
  ],
});

module.exports = { Consultation, ConsultationSchema };
