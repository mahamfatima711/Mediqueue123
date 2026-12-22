import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import notificationService from "../../services/notificationService";

export const fetchNotifications = createAsyncThunk("notifications/fetch", async () => {
  const data = await notificationService.list();
  return data;
});

export const markNotificationRead = createAsyncThunk("notifications/markRead", async (id) => {
  await notificationService.markRead(id);
  return id;
});

export const markAllNotificationsRead = createAsyncThunk("notifications/markAll", async () => {
  await notificationService.markAllRead();
  return true;
});

const slice = createSlice({
  name: "notifications",
  initialState: { items: [], unread: 0, status: "idle" },
  reducers: {
    notificationReceived(state, action) {
      state.items.unshift(action.payload);
      state.unread += 1;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchNotifications.pending, (state) => { state.status = "loading"; })
      .addCase(fetchNotifications.fulfilled, (state, action) => {
        state.items = action.payload.notifications || [];
        state.unread = action.payload.unread || 0;
        state.status = "ready";
      })
      .addCase(markNotificationRead.fulfilled, (state, action) => {
        state.items = state.items.map((n) => (n.id === Number(action.payload) ? { ...n, isRead: true } : n));
        state.unread = Math.max(0, state.unread - 1);
      })
      .addCase(markAllNotificationsRead.fulfilled, (state) => {
        state.items = state.items.map((n) => ({ ...n, isRead: true }));
        state.unread = 0;
      });
  },
});

export const { notificationReceived } = slice.actions;
export default slice.reducer;
