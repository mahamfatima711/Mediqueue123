// Shared harness for backend integration checks. Plain Node fetch against a
// live seeded server (default http://localhost:5000). Exits non-zero on any
// failed assertion so CI gates are meaningful.
const BASE = process.env.MQ_BASE || "http://localhost:5000";

const CREDS = {
  admin: { email: "admin@mediqueue.com", password: "admin123" },
  reception: { email: "reception@mediqueue.com", password: "reception123" },
  doctorA: { email: "dr.sarah@mediqueue.com", password: "doctor123" },
  doctorB: { email: "dr.ahmed@mediqueue.com", password: "doctor123" },
};

const results = [];
let failed = 0;

const record = (name, ok, detail = "") => {
  results.push({ name, ok, detail });
  if (!ok) failed++;
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? ` — ${detail}` : ""}`);
};

const assertEq = (name, actual, expected) =>
  record(name, actual === expected, `expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);

const assertOk = (name, condition, detail = "") => record(name, !!condition, detail);

const req = async (method, path, { token, body } = {}) => {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  let json = null;
  try { json = await res.json(); } catch { /* non-JSON */ }
  return { status: res.status, json };
};

const login = async (role) => {
  const { status, json } = await req("POST", "/api/auth/login", { body: CREDS[role] });
  if (status !== 200 || !json?.token) {
    throw new Error(`Login failed for ${role} (status ${status}). Run npm run seed and start the server.`);
  }
  return { token: json.token, user: json.user };
};

const makePatient = async () => {
  const email = `check.patient.${Date.now()}.${Math.floor(Math.random() * 1e4)}@mediqueue.local`;
  const reg = await req("POST", "/api/auth/register", {
    body: { name: "Check Patient", email, password: "check123", phone: "0300-9999999" },
  });
  if (reg.status === 201 && reg.json?.token) {
    return { token: reg.json.token, user: reg.json.user, email };
  }
  throw new Error(`Patient registration failed (status ${reg.status}).`);
};

const todayStr = () => new Date().toISOString().split("T")[0];
const tomorrowStr = () => {
  const d = new Date(); d.setDate(d.getDate() + 1);
  return d.toISOString().split("T")[0];
};
const dayAfterStr = () => {
  const d = new Date(); d.setDate(d.getDate() + 2);
  return d.toISOString().split("T")[0];
};

// Clean booking window for integration suites: the Monday after next plus an
// optional day offset, kept clear of legacy leave/block rows near today.
const bookingDateStr = (offsetDays = 0) => {
  const weekJitter = Math.floor(Math.random() * 8) * 7; // unique window per run
  const d = new Date();
  d.setDate(d.getDate() + 8 + weekJitter);
  const shift = (8 - d.getDay() + 7) % 7; // days until next Monday
  d.setDate(d.getDate() + shift + offsetDays);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

// A bookable doctor plus in-window slot labels derived from its schedule.
const pickDoctor = async () => {
  const { json } = await req("GET", "/api/doctors");
  const doctors = json?.doctors || [];
  if (!doctors.length) throw new Error("No doctors found — run npm run seed.");
  for (const candidate of doctors) {
    const slotsRes = await req("GET", `/api/doctors/${candidate.id}/slots?date=${tomorrowStr()}`);
    const slots = slotsRes.json?.slots || [];
    if (slots.length) return { doctor: candidate, doctors, slots };
  }
  return { doctor: doctors[0], doctors, slots: [] };
};

const freshSlots = async (doctorId, date) => {
  const res = await req("GET", `/api/doctors/${doctorId}/slots?date=${date}`);
  return res.json?.slots || [];
};

const pickBookableDoctor = async (date) => {
  const { json } = await req("GET", "/api/doctors");
  for (const candidate of json?.doctors || []) {
    const slots = await freshSlots(candidate.id, date);
    if (slots.length) return { doctor: candidate, slot: slots[0] };
  }
  throw new Error("No bookable doctor/slot for the booking window; run seed.");
};

const finish = (label) => {
  console.log(`\n${label}: ${results.length - failed}/${results.length} passed.`);
  process.exit(failed === 0 ? 0 : 1);
};

module.exports = {
  BASE, CREDS, record, assertEq, assertOk, req, login, makePatient,
  todayStr, tomorrowStr, dayAfterStr, bookingDateStr,
  pickDoctor, pickBookableDoctor, finish,
};
