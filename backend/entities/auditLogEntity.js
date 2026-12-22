// Append-only audit trail. No update or delete repository method exists for
// this entity; every write failure fails the mutating request.
const { EntitySchema } = require("typeorm");

class AuditLog {}

const AuditLogSchema = new EntitySchema({
  name: "AuditLog",
  tableName: "audit_logs",
  target: AuditLog,
  columns: {
    id: { primary: true, type: "int", generated: true },
    actorUserId: { name: "actor_user_id", type: "int", nullable: true },
    actorRole: { name: "actor_role", type: "varchar", length: 20 },
    entity: { type: "varchar", length: 50 },
    entityId: { name: "entity_id", type: "int" },
    action: { type: "varchar", length: 50 },
    reason: { type: "varchar", length: 255, nullable: true },
    prev: { type: "jsonb", nullable: true },
    next: { type: "jsonb", nullable: true },
    createdAt: { name: "created_at", type: "timestamp", createDate: true },
  },
  indices: [
    { name: "idx_audit_entity", columns: ["entity", "entityId"] },
    { name: "idx_audit_actor", columns: ["actorUserId"] },
    { name: "idx_audit_created", columns: ["createdAt"] },
  ],
});

module.exports = { AuditLog, AuditLogSchema };
