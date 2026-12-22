// Read-only aggregation window used by analyticsService and reportService.
// Loads the operational rows once per computation; services derive every
// metric from these repository results.
const { AppDataSource } = require("../config/database");

const loadAppointments = () => AppDataSource.getRepository("Appointment").find();
const loadQueueEntries = () => AppDataSource.getRepository("QueueEntry").find();
const loadDoctors = () => AppDataSource.getRepository("Doctor").find();
const loadDepartments = () => AppDataSource.getRepository("Department").find();
const loadConsultations = () => AppDataSource.getRepository("Consultation").find();
const loadPrescriptions = () => AppDataSource.getRepository("Prescription").find();

module.exports = {
  loadAppointments, loadQueueEntries, loadDoctors, loadDepartments,
  loadConsultations, loadPrescriptions,
};
