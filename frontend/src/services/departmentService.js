import api from "./apiClient";

const listDepartments = () => api.get("/departments").then((r) => r.data.departments);
const getDepartment = (id) => api.get(`/departments/${id}`).then((r) => r.data);
const departmentStats = (id) => api.get(`/departments/${id}/stats`).then((r) => r.data.stats);
const createDepartment = (payload) => api.post("/departments", payload).then((r) => r.data);
const updateDepartment = (id, payload) => api.put(`/departments/${id}`, payload).then((r) => r.data);
const deleteDepartment = (id) => api.delete(`/departments/${id}`).then((r) => r.data);
const listClinics = (id) => api.get(`/departments/${id}/clinics`).then((r) => r.data.clinics);
const createClinic = (id, payload) => api.post(`/departments/${id}/clinics`, payload).then((r) => r.data);
const updateClinic = (id, clinicId, payload) => api.put(`/departments/${id}/clinics/${clinicId}`, payload).then((r) => r.data);
const deleteClinic = (id, clinicId) => api.delete(`/departments/${id}/clinics/${clinicId}`).then((r) => r.data);

export default {
  listDepartments, getDepartment, departmentStats, createDepartment,
  updateDepartment, deleteDepartment, listClinics, createClinic, updateClinic, deleteClinic,
};
