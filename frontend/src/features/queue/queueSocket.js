// Redux listener middleware bridging Socket.IO queue events to refetches.
import { createListenerMiddleware } from "@reduxjs/toolkit";
import socketService from "../../services/socketService";
import { fetchDoctorQueue, fetchMyQueue, fetchDepartmentQueue, queueUpdated } from "./queueSlice";
import { notificationReceived } from "../notifications/notificationSlice";

export const queueSocketListener = createListenerMiddleware();

queueSocketListener.startListening({
  actionCreator: queueUpdated,
  effect: async (action, listenerApi) => {
    const state = listenerApi.getState();
    const role = state.auth.user?.role;
    const doctorBoard = state.queue.doctorBoard;
    const departmentBoard = state.queue.departmentBoard;

    if (role === "patient") {
      await listenerApi.dispatch(fetchMyQueue());
    }
    if (role === "doctor" && state.auth.user) {
      const board = doctorBoard || state.queue.doctorBoard;
      if (board?.stats) {
        // Doctor boards are keyed by the profile fetch in pages; refetch by id
        // stored on the board payload when present.
        const doctorId = board.doctorId || board.queue?.[0]?.doctor?.id;
        if (doctorId) await listenerApi.dispatch(fetchDoctorQueue(doctorId));
      }
    }
    if (departmentBoard?.stats && state.queue.departmentBoard?.departmentId) {
      await listenerApi.dispatch(fetchDepartmentQueue(state.queue.departmentBoard.departmentId));
    }
  },
});

// Attach socket handlers once the session is restored or a login completes.
const bindSocket = (store) => {
  socketService.onQueueUpdate(() => store.dispatch(queueUpdated()));
  socketService.onTokenCalled((payload) => {
    store.dispatch(notificationReceived({
      id: Date.now(),
      type: "queue_called",
      payload,
      isRead: false,
      createdAt: new Date().toISOString(),
    }));
    store.dispatch(queueUpdated());
  });
};

export const initSocketForStore = (store, token) => {
  socketService.connect(token);
  bindSocket(store);
};
