import api from "./apiClient";

const createPrescription = (payload) => api.post("/prescriptions", payload).then((r) => r.data);
const getPrescription = (id) => api.get(`/prescriptions/${id}`).then((r) => r.data.prescription);
const listForPatient = (patientId) => api.get(`/patients/${patientId}/prescriptions`).then((r) => r.data.prescriptions);
const addMedicine = (prescriptionId, payload) => api.post(`/prescriptions/${prescriptionId}/medicines`, payload).then((r) => r.data);
const updateMedicine = (prescriptionId, medicineId, payload) =>
  api.put(`/prescriptions/${prescriptionId}/medicines/${medicineId}`, payload).then((r) => r.data);
const deleteMedicine = (prescriptionId, medicineId) =>
  api.delete(`/prescriptions/${prescriptionId}/medicines/${medicineId}`).then((r) => r.data);

export default {
  createPrescription, getPrescription, listForPatient,
  addMedicine, updateMedicine, deleteMedicine,
};
