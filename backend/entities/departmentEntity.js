// Clinical unit grouping doctors and clinic rooms.
const { EntitySchema } = require("typeorm");

class Department {}

const DepartmentSchema = new EntitySchema({
  name: "Department",
  tableName: "departments",
  target: Department,
  columns: {
    id: { primary: true, type: "int", generated: true },
    name: { type: "varchar", length: 100, unique: true },
    description: { type: "text", nullable: true },
    createdAt: { name: "created_at", type: "timestamp", createDate: true },
  },
  relations: {
    headDoctor: {
      type: "many-to-one",
      target: "Doctor",
      joinColumn: { name: "head_doctor_id" },
      nullable: true,
      onDelete: "SET NULL",
    },
    doctors: { type: "one-to-many", target: "Doctor", inverseSide: "department" },
    clinics: { type: "one-to-many", target: "Clinic", inverseSide: "department" },
  },
});

module.exports = { Department, DepartmentSchema };
