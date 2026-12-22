// Socket.IO bridge. server.js injects the io instance; queue mutations call
// emitQueueUpdate so every connected dashboard refreshes in real time.
let io = null;

const setIo = (instance) => { io = instance; };

const emit = (event, payload) => {
  if (io) io.emit(event, payload);
};

const emitToRoom = (room, event, payload) => {
  if (io) io.to(room).emit(event, payload);
};

// Live queue payload for doctor/department rooms and the public display.
const emitQueueUpdate = ({ doctorId, departmentId = null, summary = null }) => {
  emit("queue:update", { doctorId, departmentId, summary, at: new Date().toISOString() });
};

const emitTokenCalled = ({ doctorId, tokenNumber, patientUserId = null }) => {
  emit("token:called", { doctorId, tokenNumber });
  if (patientUserId) emitToRoom(`user:${patientUserId}`, "queue:called", { tokenNumber, doctorId });
};

module.exports = { setIo, emit, emitToRoom, emitQueueUpdate, emitTokenCalled };
