// Front-desk staff profile linked to a receptionist-role user.
const { EntitySchema } = require("typeorm");

class Receptionist {}

const ReceptionistSchema = new EntitySchema({
  name: "Receptionist",
  tableName: "receptionists",
  target: Receptionist,
  columns: {
    id: { primary: true, type: "int", generated: true },
    deskNumber: { name: "desk_number", type: "varchar", length: 20, nullable: true },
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
  },
});

module.exports = { Receptionist, ReceptionistSchema };
