// Account identity for every role. Role drives authorization everywhere.
const { EntitySchema } = require("typeorm");

class User {}

const UserSchema = new EntitySchema({
  name: "User",
  tableName: "users",
  target: User,
  columns: {
    id: { primary: true, type: "int", generated: true },
    name: { type: "varchar", length: 100 },
    email: { type: "varchar", length: 150, unique: true },
    passwordHash: { name: "password_hash", type: "text" },
    role: {
      type: "enum",
      enum: ["patient", "doctor", "receptionist", "admin"],
      default: "patient",
    },
    phone: { type: "varchar", length: 20, nullable: true },
    isActive: { name: "is_active", type: "boolean", default: true },
    createdAt: { name: "created_at", type: "timestamp", createDate: true },
    updatedAt: { name: "updated_at", type: "timestamp", updateDate: true },
  },
  indices: [
    { name: "idx_users_role", columns: ["role"] },
    { name: "idx_users_created_at", columns: ["createdAt"] },
  ],
});

module.exports = { User, UserSchema };
