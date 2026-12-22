// Prescriptions: header per consultation plus medicine-line CRUD. Every line
// is doctor-entered; the system never suggests medication automatically.
const { AppDataSource } = require("../config/database");
const { HttpError } = require("../utils/httpError");
const consultationRepository = require("../repositories/consultationRepository");
const prescriptionRepository = require("../repositories/prescriptionRepository");
const auditService = require("./auditService");

const loadScope = async (consultationId) => {
  const consultation = await consultationRepository.findById(consultationId);
  if (!consultation) throw new HttpError(404, "Consultation not found.");
  return consultation;
};

const canView = (actor, consultation) =>
  ["admin", "receptionist"].includes(actor.role) ||
  (actor.role === "patient" && Number(consultation.patient?.user?.id) === Number(actor.id)) ||
  (actor.role === "doctor" && Number(consultation.doctor?.user?.id) === Number(actor.id));

const canMutate = (actor, consultation) =>
  actor.role === "admin" ||
  (actor.role === "doctor" && Number(consultation.doctor?.user?.id) === Number(actor.id));

const cleanMedicine = (m) => ({
  medicineName: String(m.medicineName || "").trim(),
  dosage: m.dosage || null,
  frequency: m.frequency || null,
  durationDays: m.durationDays ? Number(m.durationDays) : null,
  instructions: m.instructions || null,
});

const withMedicines = async (prescription) => ({
  ...prescription,
  medicines: await prescriptionRepository.medicinesOfPrescription(prescription.id),
});

// createOrReplace: single transaction writes the header and every medicine row.
const createOrReplace = async ({ actor, consultationId, notes, medicines }) => {
  const consultation = await loadScope(consultationId);
  if (!canMutate(actor, consultation)) {
    throw new HttpError(403, "Only the treating doctor (or admin) may issue prescriptions.");
  }
  const lines = (Array.isArray(medicines) ? medicines : []).map(cleanMedicine);
  if (!lines.length) throw new HttpError(400, "At least one medicine line is required.");
  if (lines.some((l) => !l.medicineName)) throw new HttpError(400, "Every medicine needs a name.");

  const result = await AppDataSource.transaction(async (manager) => {
    let prescription = await prescriptionRepository.findByConsultation(consultation.id);
    if (prescription) {
      const old = await prescriptionRepository.medicinesOfPrescription(prescription.id);
      for (const row of old) await manager.getRepository("PrescriptionMedicine").remove(row);
      prescription.notes = notes || prescription.notes;
    } else {
      prescription = manager.getRepository("Prescription").create({
        consultation,
        doctor: consultation.doctor,
        patient: consultation.patient,
        notes: notes || null,
      });
    }
    prescription = await manager.getRepository("Prescription").save(prescription);
    let position = 0;
    for (const line of lines) {
      await manager.getRepository("PrescriptionMedicine").save(
        manager.getRepository("PrescriptionMedicine").create({
          prescription, ...line, position: position++,
        })
      );
    }
    return prescription;
  });

  await auditService.appendAudit({
    actorId: actor.id, actorRole: actor.role,
    entity: "Prescription", entityId: result.id, action: "save",
    next: { medicines: lines.length },
  });
  return withMedicines(result);
};

const getById = async ({ actor, prescriptionId }) => {
  const prescription = await prescriptionRepository.findById(prescriptionId);
  if (!prescription) throw new HttpError(404, "Prescription not found.");
  if (!canView(actor, prescription.consultation)) throw new HttpError(403, "Access denied.");
  return withMedicines(prescription);
};

const listForPatient = async ({ actor, patientId }) => {
  const patient = await require("../repositories/patientRepository").findById(patientId);
  if (!patient) throw new HttpError(404, "Patient not found.");
  const staff = ["admin", "receptionist"].includes(actor.role);
  const own = actor.role === "patient" && Number(patient.user?.id) === Number(actor.id);
  if (!staff && !own) throw new HttpError(403, "Access denied.");
  const rows = await prescriptionRepository.listForPatient(patient.id);
  return Promise.all(rows.map(withMedicines));
};

const listForConsultation = async ({ actor, consultationId }) => {
  const consultation = await loadScope(consultationId);
  if (!canView(actor, consultation)) throw new HttpError(403, "Access denied.");
  const prescription = await prescriptionRepository.findByConsultation(consultation.id);
  return prescription ? withMedicines(prescription) : null;
};

const addMedicine = async ({ actor, prescriptionId, medicine }) => {
  const prescription = await prescriptionRepository.findById(prescriptionId);
  if (!prescription) throw new HttpError(404, "Prescription not found.");
  if (!canMutate(actor, prescription.consultation)) throw new HttpError(403, "Access denied.");
  const existing = await prescriptionRepository.medicinesOfPrescription(prescription.id);
  const line = cleanMedicine(medicine);
  if (!line.medicineName) throw new HttpError(400, "Medicine name is required.");
  const saved = await prescriptionRepository.saveMedicineNew({
    prescription, ...line, position: existing.length,
  });
  await auditService.appendAudit({
    actorId: actor.id, actorRole: actor.role,
    entity: "PrescriptionMedicine", entityId: saved.id, action: "create",
    next: auditService.snapshot(saved),
  });
  return saved;
};

const updateMedicine = async ({ actor, prescriptionId, medicineId, patch }) => {
  const prescription = await prescriptionRepository.findById(prescriptionId);
  if (!prescription) throw new HttpError(404, "Prescription not found.");
  if (!canMutate(actor, prescription.consultation)) throw new HttpError(403, "Access denied.");
  const medicines = await prescriptionRepository.medicinesOfPrescription(prescription.id);
  const row = medicines.find((m) => Number(m.id) === Number(medicineId));
  if (!row) throw new HttpError(404, "Medicine line not found.");
  const prev = auditService.snapshot(row);
  ["medicineName", "dosage", "frequency", "instructions"].forEach((f) => {
    if (patch[f] !== undefined) row[f] = patch[f];
  });
  if (patch.durationDays !== undefined) row.durationDays = patch.durationDays ? Number(patch.durationDays) : null;
  if (patch.position !== undefined) row.position = Number(patch.position);
  const saved = await prescriptionRepository.saveMedicine(row);
  await auditService.appendAudit({
    actorId: actor.id, actorRole: actor.role,
    entity: "PrescriptionMedicine", entityId: saved.id, action: "edit",
    prev, next: auditService.snapshot(saved),
  });
  return saved;
};

const deleteMedicine = async ({ actor, prescriptionId, medicineId }) => {
  const prescription = await prescriptionRepository.findById(prescriptionId);
  if (!prescription) throw new HttpError(404, "Prescription not found.");
  if (!canMutate(actor, prescription.consultation)) throw new HttpError(403, "Access denied.");
  const medicines = await prescriptionRepository.medicinesOfPrescription(prescription.id);
  const row = medicines.find((m) => Number(m.id) === Number(medicineId));
  if (!row) throw new HttpError(404, "Medicine line not found.");
  const rowId = row.id; // capture before remove(): TypeORM clears the PK
  const prev = auditService.snapshot(row);
  await prescriptionRepository.removeMedicine(row);
  await auditService.appendAudit({
    actorId: actor.id, actorRole: actor.role,
    entity: "PrescriptionMedicine", entityId: rowId, action: "delete",
    prev,
  });
  return true;
};

module.exports = {
  createOrReplace, getById, listForPatient, listForConsultation,
  addMedicine, updateMedicine, deleteMedicine,
};
