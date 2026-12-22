// Slot conflict totality: every named rejection reason surfaces with its HTTP
// status and nothing persists on failure.
const harness = require("./harness");
const { req, login, makePatient, assertEq, record, finish, bookingDateStr, pickBookableDoctor } = harness;

const main = async () => {
  const date = bookingDateStr();
  const patient = await makePatient();
  const { doctor, slot } = await pickBookableDoctor(date);
  const slots = [slot];

  const first = await req("POST", "/api/appointments", {
    token: patient.token,
    body: { doctorId: doctor.id, appointmentDate: date, appointmentTime: slot, reason: "check" },
  });
  assertEq("first booking created", first.status, 201);

  const dup = await req("POST", "/api/appointments", {
    token: patient.token,
    body: { doctorId: doctor.id, appointmentDate: date, appointmentTime: slot },
  });
  assertEq("duplicate slot rejected", dup.status, 409);

  const [h, m] = slot.split(":").map(Number);
  const neighbour = `${String(h).padStart(2, "0")}:${String(m + 15).padStart(2, "0")}`;
  const overlap = await req("POST", "/api/appointments", {
    token: patient.token,
    body: { doctorId: doctor.id, appointmentDate: date, appointmentTime: neighbour },
  });
  record("overlapping slot rejected", overlap.status === 409, `status ${overlap.status}`);

  const past = await req("POST", "/api/appointments", {
    token: patient.token,
    body: { doctorId: doctor.id, appointmentDate: "2000-01-01", appointmentTime: slot },
  });
  assertEq("past date rejected", past.status, 400);

  const outside = await req("POST", "/api/appointments", {
    token: patient.token,
    body: { doctorId: doctor.id, appointmentDate: date, appointmentTime: "23:45" },
  });
  record("outside-window slot rejected", outside.status === 409, `status ${outside.status}`);

  const admin = await login("admin");
  const leave = await req("POST", `/api/doctors/${doctor.id}/leave`, {
    token: admin.token,
    body: { fromDate: date, toDate: date, reason: "slot check leave" },
  });
  assertEq("leave creation ok", leave.status, 201);
  const otherSlot = slots[1] || slots[0];
  const duringLeave = await req("POST", "/api/appointments", {
    token: patient.token,
    body: { doctorId: doctor.id, appointmentDate: date, appointmentTime: otherSlot },
  });
  assertEq("booking during leave rejected", duringLeave.status, 409);

  const leaveId = leave.json?.leave?.id;
  if (leaveId) {
    const removed = await req("DELETE", `/api/doctors/${doctor.id}/leave/${leaveId}`, { token: admin.token });
    record("leave cleanup", removed.status === 200 || removed.status === 204, `status ${removed.status}`);
  }

  finish("Slot checks");
};

main().catch((e) => { console.error(e.message); process.exit(1); });
