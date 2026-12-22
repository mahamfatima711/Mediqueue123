import api from "./apiClient";

const list = () => api.get("/notifications").then((r) => r.data);
const markRead = (id) => api.patch(`/notifications/${id}/read`).then((r) => r.data);
const markAllRead = () => api.patch("/notifications/read-all").then((r) => r.data);

export default { list, markRead, markAllRead };
