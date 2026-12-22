import api from "./apiClient";

const myProfile = () => api.get("/patients/profile").then((r) => r.data);
const updateMyProfile = (payload) => api.put("/patients/profile", payload).then((r) => r.data);
const myAppointments = () => api.get("/patients/appointments").then((r) => r.data.appointments);
const myConsultations = () => api.get("/patients/consultations").then((r) => r.data.consultations);
const myPrescriptions = (patientId) => api.get(`/patients/${patientId}/prescriptions`).then((r) => r.data.prescriptions);

// Staff surface.
const listPatients = (params) => api.get("/patients", { params }).then((r) => r.data);
const getPatient = (id) => api.get(`/patients/${id}`).then((r) => r.data);
const createPatient = (payload) => api.post("/patients", payload).then((r) => r.data);
const updatePatient = (id, payload) => api.put(`/patients/${id}`, payload).then((r) => r.data);
const deactivatePatient = (id) => api.delete(`/patients/${id}`).then((r) => r.data);
const patientReliability = (id) => api.get(`/patients/${id}`).then((r) => r.data.reliability);

export default {
  myProfile, updateMyProfile, myAppointments, myConsultations, myPrescriptions,
  listPatients, getPatient, createPatient, updatePatient, deactivatePatient, patientReliability,
};
