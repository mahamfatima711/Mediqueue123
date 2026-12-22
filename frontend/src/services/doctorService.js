import api from "./apiClient";

const listDoctors = (params) => api.get("/doctors", { params }).then((r) => r.data.doctors);
const getDoctor = (id) => api.get(`/doctors/${id}`).then((r) => r.data.doctor);
const myProfile = () => api.get("/doctors/profile").then((r) => r.data);
const updateMyProfile = (payload) => api.put("/doctors/profile", payload).then((r) => r.data);
const myAppointments = () => api.get("/doctors/appointments").then((r) => r.data.appointments);
const myWorkload = () => api.get("/doctors/workload").then((r) => r.data.workload);
const dailyAppointments = (date) => api.get("/doctors/daily-appointments", { params: { date } }).then((r) => r.data.appointments);
const availableSlots = (doctorId, date, excludeAppointmentId) =>
  api.get(`/doctors/${doctorId}/slots`, { params: { date, excludeAppointmentId } }).then((r) => r.data.slots);
const patientHistory = (doctorId, patientId) =>
  api.get(`/doctors/${doctorId}/patient-history`, { params: { patientId } }).then((r) => r.data.history);

// Schedule, leave, blocks.
const getSchedule = (doctorId) => api.get(`/doctors/${doctorId}/schedule`).then((r) => r.data);
const replaceSchedule = (doctorId, windows) => api.put(`/doctors/${doctorId}/schedule`, { windows }).then((r) => r.data);
const listLeave = (doctorId) => api.get(`/doctors/${doctorId}/leave`).then((r) => r.data.leave);
const createLeave = (doctorId, payload) => api.post(`/doctors/${doctorId}/leave`, payload).then((r) => r.data);
const deleteLeave = (doctorId, leaveId) => api.delete(`/doctors/${doctorId}/leave/${leaveId}`).then((r) => r.data);
const listBlocks = (doctorId) => api.get(`/doctors/${doctorId}/blocks`).then((r) => r.data.blocks);
const createBlock = (doctorId, payload) => api.post(`/doctors/${doctorId}/blocks`, payload).then((r) => r.data);
const deleteBlock = (doctorId, blockId) => api.delete(`/doctors/${doctorId}/blocks/${blockId}`).then((r) => r.data);

// Admin management.
const createDoctorAccount = (payload) => api.post("/admin/create-doctor", payload).then((r) => r.data);
const updateDoctor = (id, payload) => api.put(`/doctors/${id}`, payload).then((r) => r.data);

const doctorFollowUps = () => api.get("/doctors/follow-ups").then((r) => r.data.followUps);
const referralPatients = () => api.get("/patients/directory").then((r) => r.data.patients);

export default {
  listDoctors, getDoctor, myProfile, updateMyProfile, myAppointments, myWorkload,
  dailyAppointments, availableSlots, patientHistory,
  getSchedule, replaceSchedule, listLeave, createLeave, deleteLeave,
  listBlocks, createBlock, deleteBlock,
  createDoctorAccount, updateDoctor, doctorFollowUps, referralPatients,
};
