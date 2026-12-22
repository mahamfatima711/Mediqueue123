// Doctor-to-doctor or doctor-to-department hand-off with status tracking.
const { EntitySchema } = require("typeorm");

class Referral {}

const ReferralSchema = new EntitySchema({
  name: "Referral",
  tableName: "referrals",
  target: Referral,
  columns: {
    id: { primary: true, type: "int", generated: true },
    reason: { type: "text" },
    urgency: { type: "enum", enum: ["routine", "urgent"], default: "routine" },
    status: {
      type: "enum",
      enum: ["open", "accepted", "completed", "declined"],
      default: "open",
    },
    createdAt: { name: "created_at", type: "timestamp", createDate: true },
    updatedAt: { name: "updated_at", type: "timestamp", updateDate: true },
  },
  relations: {
    fromDoctor: {
      type: "many-to-one",
      target: "Doctor",
      joinColumn: { name: "from_doctor_id" },
      eager: true,
      onDelete: "CASCADE",
    },
    toDoctor: {
      type: "many-to-one",
      target: "Doctor",
      joinColumn: { name: "to_doctor_id" },
      nullable: true,
      eager: true,
      onDelete: "SET NULL",
    },
    toDepartment: {
      type: "many-to-one",
      target: "Department",
      joinColumn: { name: "to_department_id" },
      nullable: true,
      eager: true,
      onDelete: "SET NULL",
    },
    patient: {
      type: "many-to-one",
      target: "Patient",
      joinColumn: { name: "patient_id" },
      eager: true,
      onDelete: "CASCADE",
    },
  },
  indices: [{ name: "idx_referrals_patient", columns: ["patient"] }],
});

module.exports = { Referral, ReferralSchema };
