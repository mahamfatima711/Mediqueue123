import api from "./apiClient";

const book = (payload) => api.post("/appointments", payload).then((r) => r.data);
const reschedule = (id, payload) => api.patch(`/appointments/${id}/reschedule`, payload).then((r) => r.data);
const cancel = (id, cancelReason) => api.patch(`/appointments/${id}/cancel`, { cancelReason }).then((r) => r.data);
const updateStatus = (id, payload) => api.patch(`/appointments/${id}/status`, payload).then((r) => r.data);
const saveNotes = (id, notes) => api.put(`/appointments/${id}/notes`, { notes }).then((r) => r.data);
const getAppointment = (id) => api.get(`/appointments/${id}`).then((r) => r.data.appointment);
const listAppointments = (params) => api.get("/appointments", { params }).then((r) => r.data);

// Clinical bundles scoped to the appointment.
const getConsultationBundle = (id) => api.get(`/appointments/${id}/consultation`).then((r) => r.data);
const createConsultation = (id, payload) => api.post(`/appointments/${id}/consultation`, payload).then((r) => r.data);
const savePrescriptionForAppointment = (id, payload) => api.post(`/appointments/${id}/prescription`, payload).then((r) => r.data);
const createFollowUp = (id, payload) => api.post(`/appointments/${id}/follow-up`, payload).then((r) => r.data);
const getFeedback = (id) => api.get(`/appointments/${id}/feedback`).then((r) => r.data.feedback);
const submitFeedback = (id, payload) => api.post(`/appointments/${id}/feedback`, payload).then((r) => r.data);

export default {
  book, reschedule, cancel, updateStatus, saveNotes, getAppointment, listAppointments,
  getConsultationBundle, createConsultation, savePrescriptionForAppointment,
  createFollowUp, getFeedback, submitFeedback,
};
