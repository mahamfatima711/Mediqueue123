// In-app notification row per user event (booking, reminder, queue stages).
const { EntitySchema } = require("typeorm");

class Notification {}

const NotificationSchema = new EntitySchema({
  name: "Notification",
  tableName: "notifications",
  target: Notification,
  columns: {
    id: { primary: true, type: "int", generated: true },
    type: { type: "varchar", length: 50 },
    payload: { type: "jsonb", nullable: true },
    isRead: { name: "is_read", type: "boolean", default: false },
    createdAt: { name: "created_at", type: "timestamp", createDate: true },
  },
  relations: {
    user: {
      type: "many-to-one",
      target: "User",
      joinColumn: { name: "user_id" },
      onDelete: "CASCADE",
    },
  },
  indices: [{ name: "idx_notifications_user_created", columns: ["user", "createdAt"] }],
});

module.exports = { Notification, NotificationSchema };
