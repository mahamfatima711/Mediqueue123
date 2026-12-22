// doctors table access with department-aware listing.
const { AppDataSource } = require("../config/database");

const repo = () => AppDataSource.getRepository("Doctor");

const findById = (id) => repo().findOne({ where: { id: Number(id) } });

const findByUserId = (userId) => repo().findOne({ where: { user: { id: Number(userId) } } });

const listByDepartment = (departmentId) =>
  repo().find({ where: { department: { id: Number(departmentId) } }, order: { createdAt: "DESC" } });

const listAll = () => repo().find({ order: { createdAt: "DESC" } });

const saveNew = async (data) => repo().save(repo().create(data));

const save = (doctor) => repo().save(doctor);

const countAll = () => repo().count();

module.exports = { findById, findByUserId, listByDepartment, listAll, saveNew, save, countAll };
