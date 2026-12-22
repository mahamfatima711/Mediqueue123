import api from "./apiClient";

const checkIn = (appointmentId) => api.post("/queue/checkin", { appointmentId }).then((r) => r.data);
const my = () => api.get("/queue/my").then((r) => r.data);
const forDoctor = (doctorId, date) => api.get(`/queue/doctor/${doctorId}`, { params: { date } }).then((r) => r.data);
const forDepartment = (departmentId) => api.get(`/queue/department/${departmentId}`).then((r) => r.data);
const setStage = (entryId, stage) => api.patch(`/queue/${entryId}/stage`, { stage }).then((r) => r.data);
const callPatient = (entryId) => api.patch(`/queue/${entryId}/call`).then((r) => r.data);
const startConsultation = (entryId) => api.patch(`/queue/${entryId}/start`).then((r) => r.data);
const completePatient = (entryId) => api.patch(`/queue/${entryId}/complete`).then((r) => r.data);
const markNoShow = (entryId) => api.patch(`/queue/no-show/${entryId}`).then((r) => r.data);
const setPriority = (entryId, level, reason) => api.patch(`/queue/${entryId}/priority`, { level, reason }).then((r) => r.data);
const availableSlots = (params) => api.get("/queue/slots", { params }).then((r) => r.data.slots);

export default {
  checkIn, my, forDoctor, forDepartment, setStage,
  callPatient, startConsultation, completePatient, markNoShow, setPriority, availableSlots,
};
