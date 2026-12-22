// Practitioner profile: professional details, consultation cadence, capacity.
const { EntitySchema } = require("typeorm");

class Doctor {}

const DoctorSchema = new EntitySchema({
  name: "Doctor",
  tableName: "doctors",
  target: Doctor,
  columns: {
    id: { primary: true, type: "int", generated: true },
    licenseNumber: { name: "license_number", type: "varchar", length: 50, nullable: true, unique: true },
    experienceYears: { name: "experience_years", type: "int", default: 0 },
    consultationFee: { name: "consultation_fee", type: "decimal", precision: 10, scale: 2, default: 0 },
    bio: { type: "text", nullable: true },
    availableFrom: { name: "available_from", type: "time", nullable: true },
    availableTo: { name: "available_to", type: "time", nullable: true },
    consultationDurationMinutes: { name: "consultation_duration_minutes", type: "int", default: 30 },
    maxPatientsPerDay: { name: "max_patients_per_day", type: "int", default: 20 },
    isAvailable: { name: "is_available", type: "boolean", default: true },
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
    department: {
      type: "many-to-one",
      target: "Department",
      joinColumn: { name: "department_id" },
      eager: true,
      nullable: true,
      onDelete: "SET NULL",
    },
    schedules: { type: "one-to-many", target: "DoctorSchedule", inverseSide: "doctor" },
    leaveEntries: { type: "one-to-many", target: "DoctorLeave", inverseSide: "doctor" },
    scheduleBlocks: { type: "one-to-many", target: "ScheduleBlock", inverseSide: "doctor" },
    appointments: { type: "one-to-many", target: "Appointment", inverseSide: "doctor" },
    queues: { type: "one-to-many", target: "Queue", inverseSide: "doctor" },
  },
  indices: [{ name: "idx_doctors_department", columns: ["department"] }],
});

module.exports = { Doctor, DoctorSchema };
