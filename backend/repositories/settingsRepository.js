// settings access for hospital-wide configuration rows.
const { AppDataSource } = require("../config/database");

const repo = () => AppDataSource.getRepository("Settings");

const get = (key) => repo().findOne({ where: { key } });

const all = () => repo().find();

const set = async (key, value) => {
  const row = await get(key);
  if (row) {
    row.value = value;
    return repo().save(row);
  }
  return repo().save(repo().create({ key, value }));
};

module.exports = { get, all, set };
