// consultations access: one clinical record per appointment.
const { AppDataSource } = require("../config/database");

const repo = () => AppDataSource.getRepository("Consultation");

const findById = (id) => repo().findOne({ where: { id: Number(id) } });

const findByAppointment = (appointmentId) =>
  repo().findOne({ where: { appointment: { id: Number(appointmentId) } } });

const saveNew = async (data) => repo().save(repo().create(data));

const save = (row) => repo().save(row);

const listForPatient = (patientId) =>
  repo().find({
    where: { patient: { id: Number(patientId) } },
    order: { createdAt: "DESC" },
  });

const listForDoctor = (doctorId) =>
  repo().find({
    where: { doctor: { id: Number(doctorId) } },
    order: { createdAt: "DESC" },
  });

const listAll = () => repo().find();

module.exports = { findById, findByAppointment, saveNew, save, listForPatient, listForDoctor, listAll };
