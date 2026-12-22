// Socket.IO client bound to the same JWT as REST calls. Dashboards subscribe
// to doctor/department rooms and receive queue:update + token:called events.
import { io } from "socket.io-client";

let socket = null;
const queueHandlers = new Set();
const tokenHandlers = new Set();

const connect = (token) => {
  if (socket) return socket;
  socket = io("/", {
    path: "/socket.io",
    auth: { token },
    transports: ["websocket", "polling"],
  });
  socket.on("queue:update", (payload) => queueHandlers.forEach((fn) => fn(payload)));
  socket.on("token:called", (payload) => tokenHandlers.forEach((fn) => fn(payload)));
  socket.on("queue:called", (payload) => tokenHandlers.forEach((fn) => payload));
  return socket;
};

const disconnect = () => {
  if (socket) socket.disconnect();
  socket = null;
};

const subscribeRoom = (room) => {
  if (socket) socket.emit("queue:subscribe", room);
};

const unsubscribeRoom = (room) => {
  if (socket) socket.emit("queue:unsubscribe", room);
};

const onQueueUpdate = (fn) => { queueHandlers.add(fn); };
const onTokenCalled = (fn) => { tokenHandlers.add(fn); };

export default { connect, disconnect, subscribeRoom, unsubscribeRoom, onQueueUpdate, onTokenCalled };
