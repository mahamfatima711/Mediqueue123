// notifications access.
const { AppDataSource } = require("../config/database");

const repo = () => AppDataSource.getRepository("Notification");

const saveNew = async (data) => repo().save(repo().create(data));

const listForUser = (userId, limit = 100) =>
  repo().find({ where: { user: { id: Number(userId) } }, order: { createdAt: "DESC" }, take: limit });

const findByIdAndUser = (id, userId) =>
  repo().findOne({ where: { id: Number(id), user: { id: Number(userId) } } });

const save = (row) => repo().save(row);

const markAllReadForUser = async (userId) => {
  await repo().createQueryBuilder("n")
    .update()
    .set({ isRead: true })
    .where("user_id = :uid AND is_read = false", { uid: Number(userId) })
    .execute();
};

const listByType = (type) => repo().find({ where: { type } });

const staleReadBefore = async (cutoff) => {
  const rows = await repo().find({ where: { isRead: true } });
  return rows.filter((n) => new Date(n.createdAt) < cutoff);
};

const remove = (row) => repo().remove(row);

module.exports = { saveNew, listForUser, findByIdAndUser, save, markAllReadForUser, listByType, staleReadBefore, remove };
