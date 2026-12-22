// Appointment lifecycle: book -> reschedule (conflict re-check) -> cancel,
// asserting audit rows exist for each mutation.
const harness = require("./harness");
const { req, login, makePatient, assertEq, record, finish, bookingDateStr, pickBookableDoctor } = harness;

const main = async () => {
  const date = bookingDateStr();
  const altDate = bookingDateStr(1);
  const patient = await makePatient();
  const admin = await login("admin");
  const { doctor, slot } = await pickBookableDoctor(date);

  const create = await req("POST", "/api/appointments", {
    token: patient.token,
    body: { doctorId: doctor.id, appointmentDate: date, appointmentTime: slot, reason: "lifecycle check" },
  });
  assertEq("booking created", create.status, 201);
  const appt = create.json.appointment;

  const resched = await req("PATCH", `/api/appointments/${appt.id}/reschedule`, {
    token: patient.token,
    body: { appointmentDate: altDate, appointmentTime: slot },
  });
  assertEq("reschedule accepted", resched.status, 200);

  const dupResched = await req("PATCH", `/api/appointments/${appt.id}/reschedule`, {
    token: patient.token,
    body: { appointmentDate: altDate, appointmentTime: slot },
  });
  record("reschedule into own slot tolerated or conflict-flagged", [200, 409].includes(dupResched.status),
    `status ${dupResched.status}`);

  const cancel = await req("PATCH", `/api/appointments/${appt.id}/cancel`, {
    token: patient.token,
    body: { cancelReason: "lifecycle check cancel" },
  });
  assertEq("cancel accepted", cancel.status, 200);
  assertEq("cancelled status persisted", cancel.json.appointment.status, "cancelled");

  const recancel = await req("PATCH", `/api/appointments/${appt.id}/cancel`, {
    token: patient.token, body: {},
  });
  assertEq("second cancel rejected", recancel.status, 400);

  const audit = await req("GET", `/api/admin/audit?entity=Appointment&entityId=${appt.id}`, { token: admin.token });
  assertEq("audit query ok", audit.status, 200);
  const actions = (audit.json.audit || []).map((r) => r.action);
  record("audit rows cover create/reschedule/cancel",
    ["create", "reschedule", "cancel"].every((a) => actions.includes(a)),
    JSON.stringify(actions));

  finish("Lifecycle checks");
};

main().catch((e) => { console.error(e.message); process.exit(1); });
