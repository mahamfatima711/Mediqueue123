import api from "./apiClient";

const createReferral = (payload) => api.post("/referrals", payload).then((r) => r.data);
const listReferrals = () => api.get("/referrals").then((r) => r.data);
const updateStatus = (id, status) => api.patch(`/referrals/${id}/status`, { status }).then((r) => r.data);

export default { createReferral, listReferrals, updateStatus };
