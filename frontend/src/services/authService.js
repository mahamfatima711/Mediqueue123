import api from "./apiClient";

const register = (payload) => api.post("/auth/register", payload).then((r) => r.data);
const login = (payload) => api.post("/auth/login", payload).then((r) => r.data);
const me = () => api.get("/auth/me").then((r) => r.data.user);
const changePassword = (payload) => api.put("/auth/password", payload).then((r) => r.data);
const updateAccount = (payload) => api.put("/auth/account", payload).then((r) => r.data);

export default { register, login, me, changePassword, updateAccount };
