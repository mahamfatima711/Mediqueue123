// Clinical profile owned by a patient-role user.
const { EntitySchema } = require("typeorm");

class Patient {}

const PatientSchema = new EntitySchema({
  name: "Patient",
  tableName: "patients",
  target: Patient,
  columns: {
    id: { primary: true, type: "int", generated: true },
    dateOfBirth: { name: "date_of_birth", type: "date", nullable: true },
    gender: { type: "varchar", length: 10, nullable: true },
    bloodGroup: { name: "blood_group", type: "varchar", length: 5, nullable: true },
    address: { type: "text", nullable: true },
    emergencyContact: { name: "emergency_contact", type: "varchar", length: 100, nullable: true },
    medicalHistory: { name: "medical_history", type: "text", nullable: true },
    createdAt: { name: "created_at", type: "timestamp", createDate: true },
  },
  relations: {
    user: {
      type: "one-to-one",
      target: "User",
      joinColumn: { name: "user_id" },
      eager: true,
      onDelete: "CASCADE",
    },
    appointments: { type: "one-to-many", target: "Appointment", inverseSide: "patient" },
    consultations: { type: "one-to-many", target: "Consultation", inverseSide: "patient" },
    prescriptions: { type: "one-to-many", target: "Prescription", inverseSide: "patient" },
    followUps: { type: "one-to-many", target: "FollowUp", inverseSide: "patient" },
  },
  indices: [{ name: "idx_patients_user", columns: ["user"] }],
});

module.exports = { Patient, PatientSchema };
