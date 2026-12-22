// RBAC closure: unauthenticated → 401, wrong role → 403, allowed role → 2xx;
// ownership guards for patients/doctors; priority override doctor denial.
const harness = require("./harness");
const { req, login, makePatient, record, assertEq, finish } = harness;

const main = async () => {
  const admin = await login("admin");
  const reception = await login("reception");
  const doctor = await login("doctorA");
  const patient = await makePatient();

  const cases = [
    ["GET /api/auth/me unauthenticated", "GET", "/api/auth/me", null, 401],
    ["GET /api/admin/users as patient", "GET", "/api/admin/users", patient.token, 403],
    ["GET /api/admin/users as doctor", "GET", "/api/admin/users", doctor.token, 403],
    ["GET /api/admin/users as receptionist", "GET", "/api/admin/users", reception.token, 403],
    ["GET /api/admin/users as admin", "GET", "/api/admin/users", admin.token, 200],
    ["GET /api/reception/dashboard as patient", "GET", "/api/reception/dashboard", patient.token, 403],
    ["GET /api/reception/dashboard as doctor", "GET", "/api/reception/dashboard", doctor.token, 403],
    ["GET /api/reception/dashboard as receptionist", "GET", "/api/reception/dashboard", reception.token, 200],
    ["POST /api/appointments as receptionist", "POST", "/api/appointments", reception.token, 403],
    ["GET /api/patients/profile as patient", "GET", "/api/patients/profile", patient.token, 200],
    ["GET /api/patients/profile as doctor", "GET", "/api/patients/profile", doctor.token, 403],
    ["GET /api/queue/my as patient", "GET", "/api/queue/my", patient.token, 200],
    ["GET /api/queue/my as doctor", "GET", "/api/queue/my", doctor.token, 403],
    ["GET /api/doctors unauthenticated", "GET", "/api/doctors", null, 200],
    ["GET /api/admin/audit as receptionist", "GET", "/api/admin/audit", reception.token, 403],
    ["GET /api/admin/audit as admin", "GET", "/api/admin/audit", admin.token, 200],
    ["GET /api/reports/daily as receptionist", "GET", "/api/reports/daily", reception.token, 403],
    ["GET /api/reports/daily as admin", "GET", "/api/reports/daily", admin.token, 200],
    ["GET /api/queue/department/1 as patient", "GET", "/api/queue/department/1", patient.token, 403],
    ["GET /api/patients listing as doctor", "GET", "/api/patients", doctor.token, 403],
    ["POST /api/prescriptions as patient", "POST", "/api/prescriptions", patient.token, 403],
    ["POST /api/prescriptions as receptionist", "POST", "/api/prescriptions", reception.token, 403],
    ["PUT /api/admin/settings/noShowThreshold as receptionist", "PUT", "/api/admin/settings/noShowThreshold", reception.token, 403],
    ["PUT /api/admin/users/1/password as receptionist", "PUT", "/api/admin/users/1/password", reception.token, 403],
    ["PUT /api/admin/users/1/password as patient", "PUT", "/api/admin/users/1/password", patient.token, 403],
    ["GET /api/feedback admin listing as patient", "GET", "/api/feedback", patient.token, 403],
    ["GET /api/doctors/:id/patient-history as patient", "GET", "/api/doctors/1/patient-history", patient.token, 403],
  ];

  for (const [name, method, path, token, expected] of cases) {
    const { status } = await req(method, path, { token });
    assertEq(name, status, expected);
  }

  // Patient cannot cancel a foreign appointment (none exists → 404 not 403 is
  // acceptable only if ownership check precedes fetch; assert non-success).
  const foreign = await req("PATCH", "/api/appointments/999999/cancel", { token: patient.token, body: {} });
  record("patient cancel foreign appointment rejected", foreign.status === 403 || foreign.status === 404,
    `status ${foreign.status}`);

  // Doctor priority override must be rejected outright.
  const promote = await req("PATCH", "/api/queue/1/priority", {
    token: doctor.token, body: { level: "emergency", reason: "doctor attempt" },
  });
  assertEq("doctor priority promotion denied", promote.status, 403);

  // Admin self-deactivation guard.
  const selfToggle = await req("PUT", `/api/admin/users/${admin.user.id}/toggle`, { token: admin.token });
  assertEq("admin self-deactivation guard", selfToggle.status, 400);

  // Cross-patient clinical read must never succeed for a patient token.
  const foreignRx = await req("GET", "/api/patients/1/prescriptions", { token: patient.token });
  record("patient reading another patient's prescriptions rejected",
    [403, 404].includes(foreignRx.status), `status ${foreignRx.status}`);

  // Admin password reset must be rejected when too short, accepted when valid.
  const resetShort = await req("PUT", `/api/admin/users/${patient.user.id}/password`, {
    token: admin.token, body: { newPassword: "123" },
  });
  assertEq("admin password reset rejects short password", resetShort.status, 400);
  const resetOk = await req("PUT", `/api/admin/users/${patient.user.id}/password`, {
    token: admin.token, body: { newPassword: "patient456" },
  });
  assertEq("admin password reset succeeds", resetOk.status, 200);
  const relogin = await req("POST", "/api/auth/login", {
    body: { email: patient.email, password: "patient456" },
  });
  assertEq("patient logs in with reset password", relogin.status, 200);

  finish("Role checks");
};

main().catch((e) => { console.error(e.message); process.exit(1); });
