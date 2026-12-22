import api from "./apiClient";

const stats = () => api.get("/admin/stats").then((r) => r.data.stats);
const analytics = (params) => api.get("/admin/analytics", { params }).then((r) => r.data);
const report = (period, anchor) => api.get("/admin/reports", { params: { period, anchor } }).then((r) => r.data.report);
const listUsers = (params) => api.get("/admin/users", { params }).then((r) => r.data);
const toggleUser = (id) => api.put(`/admin/users/${id}/toggle`).then((r) => r.data);
const changeRole = (id, role) => api.put(`/admin/users/${id}/role`, { role }).then((r) => r.data);
const resetPassword = (id, newPassword) => api.put(`/admin/users/${id}/password`, { newPassword }).then((r) => r.data);
const createReceptionist = (payload) => api.post("/admin/create-receptionist", payload).then((r) => r.data);
const createPatient = (payload) => api.post("/admin/create-patient", payload).then((r) => r.data);
const getSettings = () => api.get("/admin/settings").then((r) => r.data.settings);
const updateSetting = (key, value) => api.put(`/admin/settings/${key}`, { value }).then((r) => r.data);
const listAudit = (params) => api.get("/admin/audit", { params }).then((r) => r.data);

export default {
  stats, analytics, report, listUsers, toggleUser, changeRole, resetPassword,
  createReceptionist, createPatient, getSettings, updateSetting, listAudit,
};
