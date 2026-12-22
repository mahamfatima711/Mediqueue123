// Prescription header issued from one consultation; medicine lines live in
// prescription_medicines.
const { EntitySchema } = require("typeorm");

class Prescription {}

const PrescriptionSchema = new EntitySchema({
  name: "Prescription",
  tableName: "prescriptions",
  target: Prescription,
  columns: {
    id: { primary: true, type: "int", generated: true },
    notes: { type: "text", nullable: true },
    createdAt: { name: "created_at", type: "timestamp", createDate: true },
    updatedAt: { name: "updated_at", type: "timestamp", updateDate: true },
  },
  relations: {
    consultation: {
      type: "one-to-one",
      target: "Consultation",
      joinColumn: { name: "consultation_id" },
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
    medicines: { type: "one-to-many", target: "PrescriptionMedicine", inverseSide: "prescription" },
  },
  indices: [
    { name: "idx_prescriptions_doctor", columns: ["doctor"] },
    { name: "idx_prescriptions_patient", columns: ["patient"] },
  ],
});

module.exports = { Prescription, PrescriptionSchema };
