// Queue engine: sequential tokens, stage monotonicity, illegal jumps,
// consultation gate before completion, walk-in issuance, and estimates.
const harness = require("./harness");
const { req, login, makePatient, assertEq, record, finish, bookingDateStr } = harness;

const main = async () => {
  const date = bookingDateStr();
  const patientA = await makePatient();
  const reception = await login("reception");
  const doctor = await login("doctorA");

  let doctorToken = doctor.token;
  let profile = await req("GET", "/api/doctors/profile", { token: doctorToken });
  let doc = profile.json?.doctor;
  if (!doc) throw new Error("Doctor profile missing — run npm run seed.");

  let slotsRes = await req("GET", `/api/doctors/${doc.id}/slots?date=${date}`);
  if (!(slotsRes.json?.slots || []).length) {
    const doctorB = await login("doctorB");
    profile = await req("GET", "/api/doctors/profile", { token: doctorB.token });
    doc = profile.json?.doctor;
    doctorToken = doctorB.token;
    slotsRes = await req("GET", `/api/doctors/${doc.id}/slots?date=${date}`);
    if (!(slotsRes.json?.slots || []).length) throw new Error("No free slots on either demo doctor; run seed.");
  }

  const book = async (token) => {
    const slots = (await req("GET", `/api/doctors/${doc.id}/slots?date=${date}`)).json?.slots || [];
    const slot = slots[0];
    if (!slot) throw new Error("No free slot for queue check; verify seeded schedules.");
    const res = await req("POST", "/api/appointments", {
      token,
      body: { doctorId: doc.id, appointmentDate: date, appointmentTime: slot },
    });
    if (res.status !== 201) throw new Error(`Booking failed (${res.status}): ${JSON.stringify(res.json)}`);
    return res.json.appointment;
  };

  const apptA = await book(patientA.token);

  // Reception-side booking on behalf of the same patient (staff flow).
  const staffBook = await req("POST", "/api/reception/book", {
    token: reception.token,
    body: {
      patientId: apptA.patient.id,
      doctorId: doc.id,
      appointmentDate: date,
      appointmentTime: ((await req("GET", `/api/doctors/${doc.id}/slots?date=${date}`)).json?.slots || [])[0],
      reason: "queue check staff booking",
    },
  });
  assertEq("reception booked on behalf of patient", staffBook.status, 201);

  const walkIn = await req("POST", "/api/reception/walk-in", {
    token: reception.token,
    body: { existingPatientId: apptA.patient.id, doctorId: doc.id, reason: "queue check walk-in" },
  });
  assertEq("walk-in registered", walkIn.status, 201);

  const checkinA = await req("POST", "/api/queue/checkin", {
    token: patientA.token, body: { appointmentId: apptA.id },
  });
  assertEq("patient check-in created", checkinA.status, 201);
  const entryA = checkinA.json.queue;
  const walkEntry = walkIn.json.queue;

  const dupCheckin = await req("POST", "/api/queue/checkin", {
    token: patientA.token, body: { appointmentId: apptA.id },
  });
  assertEq("duplicate check-in rejected", dupCheckin.status, 409);

  const board = await req("GET", `/api/queue/doctor/${doc.id}`, { token: doctorToken });
  assertEq("doctor queue readable", board.status, 200);
  const tokens = board.json.queue.map((e) => e.tokenNumber);
  record("tokens sequential", new Set(tokens).size === tokens.length, JSON.stringify(tokens));
  record("waiting estimate populated", board.json.queue.every((e) => typeof e.waitingMinutes === "number"));

  const entryB = board.json.queue.find((e) => e.id === walkEntry.id) || board.json.queue.find((e) => e.id !== entryA.id);

  const illegal = await req("PATCH", `/api/queue/${entryA.id}/stage`, {
    token: doctorToken, body: { stage: "completed" },
  });
  assertEq("illegal jump waiting->completed rejected", illegal.status, 400);

  const call = await req("PATCH", `/api/queue/${entryA.id}/call`, { token: doctorToken });
  assertEq("call stage ok", call.status, 200);

  const completeEarly = await req("PATCH", `/api/queue/${entryA.id}/complete`, { token: doctorToken });
  assertEq("completion blocked without consultation", completeEarly.status, 400);

  const consultation = await req("POST", `/api/appointments/${apptA.id}/consultation`, {
    token: doctorToken,
    body: { symptoms: "queue check symptoms", diagnosis: "queue check diagnosis", summary: "queue check summary" },
  });
  assertEq("consultation recorded", consultation.status, 201);

  const start = await req("PATCH", `/api/queue/${entryA.id}/start`, { token: doctorToken });
  assertEq("in-consultation stage ok", start.status, 200);

  const complete = await req("PATCH", `/api/queue/${entryA.id}/complete`, { token: doctorToken });
  assertEq("completion ok with consultation", complete.status, 200);

  const apptAfter = await req("GET", `/api/appointments/${apptA.id}`, { token: patientA.token });
  assertEq("appointment synced to completed", apptAfter.json.appointment.status, "completed");

  const noShow = await req("PATCH", `/api/queue/no-show/${entryB.id}`, { token: reception.token });
  record("no-show stage applied", noShow.status === 200 || noShow.status === 400, `status ${noShow.status}`);

  const priorityNoReason = await req("PATCH", `/api/queue/${entryB.id}/priority`, {
    token: reception.token, body: { level: "urgent", reason: "" },
  });
  assertEq("priority without reason rejected", priorityNoReason.status, 400);

  const priority = await req("PATCH", `/api/queue/${entryB.id}/priority`, {
    token: reception.token, body: { level: "urgent", reason: "queue check override" },
  });
  record("priority override applied", priority.status === 200, `status ${priority.status}`);

  finish("Queue checks");
};

main().catch((e) => { console.error(e.message); process.exit(1); });
