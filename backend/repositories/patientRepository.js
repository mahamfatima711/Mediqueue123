// patients table access: profile CRUD plus paged search for staff lists.
const { AppDataSource } = require("../config/database");

const repo = () => AppDataSource.getRepository("Patient");

const findByUserId = (userId) => repo().findOne({ where: { user: { id: Number(userId) } } });

const findById = (id) => repo().findOne({ where: { id: Number(id) } });

const saveNew = async (data) => repo().save(repo().create(data));

const save = (patient) => repo().save(patient);

const searchPaged = ({ search, gender, skip, limit }) => {
  const qb = repo().createQueryBuilder("p")
    .leftJoinAndSelect("p.user", "pu");
  if (search) {
    qb.andWhere("(pu.name ILIKE :s OR pu.email ILIKE :s OR pu.phone ILIKE :s)", { s: `%${search}%` });
  }
  if (gender) qb.andWhere("p.gender = :gender", { gender });
  qb.orderBy("p.createdAt", "DESC").skip(skip).take(limit);
  return qb.getManyAndCount();
};

const countAll = () => repo().count();

module.exports = { findByUserId, findById, saveNew, save, searchPaged, countAll };
