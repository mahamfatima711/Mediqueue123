// users table access only. No service touches the DataSource directly.
const { AppDataSource } = require("../config/database");

const repo = () => AppDataSource.getRepository("User");

const findByEmail = (email) => repo().findOne({ where: { email } });

const findById = (id) => repo().findOne({ where: { id: Number(id) } });

const create = (data) => repo().create(data);

const save = (user) => repo().save(user);

const saveNew = async (data) => repo().save(repo().create(data));

const remove = (user) => repo().remove(user);

const listPaged = ({ role, search, skip, limit }) => {
  const qb = repo().createQueryBuilder("u").select([
    "u.id", "u.name", "u.email", "u.role", "u.phone", "u.isActive", "u.createdAt",
  ]);
  if (role) qb.andWhere("u.role = :role", { role });
  if (search) {
    qb.andWhere("(u.name ILIKE :s OR u.email ILIKE :s)", { s: `%${search}%` });
  }
  qb.orderBy("u.createdAt", "DESC").skip(skip).take(limit);
  return qb.getManyAndCount();
};

const countByRole = (role) => repo().count({ where: { role } });

module.exports = { findByEmail, findById, create, save, saveNew, remove, listPaged, countByRole };
