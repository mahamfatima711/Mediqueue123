import { configureStore } from "@reduxjs/toolkit";
import authReducer from "../features/auth/authSlice";
import notificationReducer from "../features/notifications/notificationSlice";
import queueReducer from "../features/queue/queueSlice";
import { queueSocketListener } from "../features/queue/queueSocket";

export const store = configureStore({
  reducer: {
    auth: authReducer,
    notifications: notificationReducer,
    queue: queueReducer,
  },
  middleware: (getDefault) =>
    getDefault().concat(queueSocketListener.middleware),
});
