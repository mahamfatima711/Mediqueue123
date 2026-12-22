// referrals access.
const { AppDataSource } = require("../config/database");

const repo = () => AppDataSource.getRepository("Referral");

const findById = (id) => repo().findOne({ where: { id: Number(id) } });

const saveNew = async (data) => repo().save(repo().create(data));

const save = (row) => repo().save(row);

const listAll = () => repo().find({ order: { createdAt: "DESC" } });

const listForPatient = (patientId) =>
  repo().find({ where: { patient: { id: Number(patientId) } }, order: { createdAt: "DESC" } });

module.exports = { findById, saveNew, save, listAll, listForPatient };
