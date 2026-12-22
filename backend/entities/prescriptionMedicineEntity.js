// One medicine line: name, dosage, frequency, duration, instructions.
const { EntitySchema } = require("typeorm");

class PrescriptionMedicine {}

const PrescriptionMedicineSchema = new EntitySchema({
  name: "PrescriptionMedicine",
  tableName: "prescription_medicines",
  target: PrescriptionMedicine,
  columns: {
    id: { primary: true, type: "int", generated: true },
    medicineName: { name: "medicine_name", type: "varchar", length: 150 },
    dosage: { type: "varchar", length: 100, nullable: true },
    frequency: { type: "varchar", length: 100, nullable: true },
    durationDays: { name: "duration_days", type: "int", nullable: true },
    instructions: { type: "text", nullable: true },
    position: { type: "int", default: 0 },
    createdAt: { name: "created_at", type: "timestamp", createDate: true },
  },
  relations: {
    prescription: {
      type: "many-to-one",
      target: "Prescription",
      joinColumn: { name: "prescription_id" },
      eager: true,
      onDelete: "CASCADE",
    },
  },
  indices: [{ name: "idx_medicines_prescription", columns: ["prescription"] }],
});

module.exports = { PrescriptionMedicine, PrescriptionMedicineSchema };
