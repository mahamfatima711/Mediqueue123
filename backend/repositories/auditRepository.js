// Append-only audit access. There is deliberately no update or delete path.
const { AppDataSource } = require("../config/database");

const repo = () => AppDataSource.getRepository("AuditLog");

const appendNew = async (data) => repo().save(repo().create(data));

const listFiltered = ({ entity, entityId, actor, action, from, to, skip, limit }) => {
  const qb = repo().createQueryBuilder("l");
  if (entity) qb.andWhere("l.entity = :entity", { entity });
  if (entityId) qb.andWhere("l.entityId = :entityId", { entityId: Number(entityId) });
  if (actor) qb.andWhere("l.actorUserId = :actor", { actor: Number(actor) });
  if (action) qb.andWhere("l.action = :action", { action });
  if (from) qb.andWhere("l.createdAt >= :from", { from: `${from} 00:00:00` });
  if (to) qb.andWhere("l.createdAt <= :to", { to: `${to} 23:59:59` });
  qb.orderBy("l.createdAt", "DESC").skip(skip).take(limit);
  return qb.getManyAndCount();
};

const listAll = (limit = 500) => repo().find({ order: { createdAt: "DESC" }, take: limit });

module.exports = { appendNew, listFiltered, listAll };
