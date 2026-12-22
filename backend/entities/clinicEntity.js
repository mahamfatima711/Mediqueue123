// Physical consultation room owned by a department.
const { EntitySchema } = require("typeorm");

class Clinic {}

const ClinicSchema = new EntitySchema({
  name: "Clinic",
  tableName: "clinics",
  target: Clinic,
  columns: {
    id: { primary: true, type: "int", generated: true },
    roomIdentifier: { name: "room_identifier", type: "varchar", length: 50 },
    location: { type: "varchar", length: 100, nullable: true },
    createdAt: { name: "created_at", type: "timestamp", createDate: true },
  },
  relations: {
    department: {
      type: "many-to-one",
      target: "Department",
      joinColumn: { name: "department_id" },
      eager: true,
      onDelete: "CASCADE",
    },
  },
  uniques: [{ name: "uq_clinic_department_room", columns: ["department", "roomIdentifier"] }],
});

module.exports = { Clinic, ClinicSchema };
