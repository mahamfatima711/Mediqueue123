// prescriptions + prescription_medicines access.
const { AppDataSource } = require("../config/database");

const rxRepo = () => AppDataSource.getRepository("Prescription");
const medRepo = () => AppDataSource.getRepository("PrescriptionMedicine");

const findById = (id) => rxRepo().findOne({ where: { id: Number(id) } });

const findByConsultation = (consultationId) =>
  rxRepo().findOne({ where: { consultation: { id: Number(consultationId) } } });

const saveNew = async (data) => rxRepo().save(rxRepo().create(data));

const save = (row) => rxRepo().save(row);

const medicinesOfPrescription = (prescriptionId) =>
  medRepo().find({
    where: { prescription: { id: Number(prescriptionId) } },
    order: { position: "ASC", id: "ASC" },
  });

const saveMedicineNew = async (data) => medRepo().save(medRepo().create(data));

const saveMedicine = (row) => medRepo().save(row);

const removeMedicine = (row) => medRepo().remove(row);

const listForPatient = (patientId) =>
  rxRepo().find({
    where: { patient: { id: Number(patientId) } },
    order: { createdAt: "DESC" },
  });

const listAll = () => rxRepo().find();

module.exports = {
  findById, findByConsultation, saveNew, save, medicinesOfPrescription,
  saveMedicineNew, saveMedicine, removeMedicine, listForPatient, listAll,
};
