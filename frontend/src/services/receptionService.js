import api from "./apiClient";

const registerWalkIn = (payload) => api.post("/reception/walk-in", payload).then((r) => r.data);
const bookForPatient = (payload) => api.post("/reception/book", payload).then((r) => r.data);
const checkInAppointment = (appointmentId) => api.post(`/reception/${appointmentId}/checkin`).then((r) => r.data);
const dashboard = () => api.get("/reception/dashboard").then((r) => r.data);

export default { registerWalkIn, bookForPatient, checkInAppointment, dashboard };
