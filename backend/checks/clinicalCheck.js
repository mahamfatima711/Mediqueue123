// Clinical closure: consultation record, prescription persistence + read
// scoping, follow-up linkage, referral transitions, feedback singularity.
const harness = require("./harness");
const { req, login, makePatient, assertEq, record, finish, bookingDateStr } = harness;

const main = async () => {
  const date = bookingDateStr();
  const patient = await makePatient();
  const doctor = await login("doctorA");
  const otherDoctor = await login("doctorB");
  const admin = await login("admin");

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

  const slot = (slotsRes.json?.slots || [])[0];
  if (!slot) throw new Error("No free slot for clinical check.");

  const create = await req("POST", "/api/appointments", {
    token: patient.token,
    body: { doctorId: doc.id, appointmentDate: date, appointmentTime: slot, reason: "clinical check" },
  });
  const appt = create.json.appointment;

  const checkin = await req("POST", "/api/queue/checkin", {
    token: patient.token, body: { appointmentId: appt.id },
  });
  assertEq("check-in created", checkin.status, 201);
  const entry = checkin.json.queue;

  const foreignWrite = await req("POST", `/api/appointments/${appt.id}/consultation`, {
    token: otherDoctor.token,
    body: { symptoms: "should be rejected" },
  });
  record("non-treating doctor write rejected", foreignWrite.status === 403, `status ${foreignWrite.status}`);

  const consultation = await req("POST", `/api/appointments/${appt.id}/consultation`, {
    token: doctorToken,
    body: { symptoms: "fever", observations: "mild", diagnosis: "viral fever", summary: "rest and fluids" },
  });
  assertEq("consultation recorded by treating doctor", consultation.status, 201);
  const consultationId = consultation.json.consultation.id;

  const prescription = await req("POST", `/api/appointments/${appt.id}/prescription`, {
    token: doctorToken,
    body: {
      consultationId,
      notes: "take with meals",
      medicines: [
        { medicineName: "Paracetamol", dosage: "500mg", frequency: "3x daily", durationDays: 5, instructions: "after food" },
        { medicineName: "Vitamin C", dosage: "1000mg", frequency: "1x daily", durationDays: 7 },
      ],
    },
  });
  assertEq("prescription saved", prescription.status, 201);
  assertEq("medicine lines persisted", prescription.json.prescription.medicines.length, 2);

  const mine = await req("GET", `/api/patients/${appt.patient.id}/prescriptions`, { token: patient.token });
  assertEq("patient prescription list readable", mine.status, 200);

  const bundle = await req("GET", `/api/appointments/${appt.id}/consultation`, { token: patient.token });
  assertEq("consultation bundle readable by patient", bundle.status, 200);
  record("bundle exposes prescription", !!bundle.json.prescription, "prescription present");

  const rxId = prescription.json.prescription.id;
  const medId = prescription.json.prescription.medicines[0].id;
  const medEdit = await req("PUT", `/api/prescriptions/${rxId}/medicines/${medId}`, {
    token: doctorToken, body: { dosage: "650mg" },
  });
  assertEq("medicine line editable", medEdit.status, 200);

  const followUp = await req("POST", `/api/appointments/${appt.id}/follow-up`, {
    token: doctorToken,
    body: { decline: true, reason: "return if symptoms persist" },
  });
  assertEq("declined follow-up recorded", followUp.status, 201);

  const followUpsMine = await req("GET", "/api/follow-ups/mine", { token: patient.token });
  assertEq("patient follow-up listing ok", followUpsMine.status, 200);

  const referral = await req("POST", "/api/referrals", {
    token: doctorToken,
    body: { patientId: appt.patient.id, toDepartmentId: 1, reason: "clinical check referral" },
  });
  assertEq("referral created", referral.status, 201);

  const referralAccepted = await req("PATCH", `/api/referrals/${referral.json.referral.id}/status`, {
    token: admin.token, body: { status: "accepted" },
  });
  assertEq("referral status transition", referralAccepted.status, 200);

  await req("PATCH", `/api/queue/${entry.id}/call`, { token: doctorToken });
  await req("PATCH", `/api/queue/${entry.id}/start`, { token: doctorToken });
  const complete = await req("PATCH", `/api/queue/${entry.id}/complete`, { token: doctorToken });
  assertEq("visit completed with clinical records", complete.status, 200);

  const feedback = await req("POST", `/api/appointments/${appt.id}/feedback`, {
    token: patient.token, body: { rating: 5, comment: "excellent care" },
  });
  assertEq("feedback submitted", feedback.status, 201);

  const feedbackAgain = await req("POST", `/api/appointments/${appt.id}/feedback`, {
    token: patient.token, body: { rating: 4 },
  });
  assertEq("feedback singular — edit path used", feedbackAgain.status, 200);

  const ratings = await req("GET", "/api/doctors/ratings");
  record("ratings aggregate present", Array.isArray(ratings.json?.ratings), "ratings array");

  finish("Clinical checks");
};

main().catch((e) => { console.error(e.message); process.exit(1); });
