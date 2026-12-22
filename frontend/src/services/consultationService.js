import api from "./apiClient";

const getConsultation = (id) => api.get(`/consultations/${id}`).then((r) => r.data.consultation);
const updateConsultation = (id, payload) => api.put(`/consultations/${id}`, payload).then((r) => r.data);

export default { getConsultation, updateConsultation };
