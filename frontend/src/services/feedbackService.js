import api from "./apiClient";

const myFeedback = () => api.get("/feedback/mine").then((r) => r.data.feedback);
const doctorRatings = () => api.get("/feedback/doctors").then((r) => r.data.ratings);
const allFeedback = () => api.get("/feedback").then((r) => r.data);

export default { myFeedback, doctorRatings, allFeedback };
