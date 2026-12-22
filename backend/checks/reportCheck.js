// Analytics + report payload shape, walk-in/scheduled mix, and audit listing.
const harness = require("./harness");
const { req, login, assertEq, record, finish } = harness;

const main = async () => {
  const admin = await login("admin");

  const analytics = await req("GET", "/api/admin/analytics?period=monthly", { token: admin.token });
  assertEq("analytics ok", analytics.status, 200);
  const a = analytics.json;
  record("workload present", Array.isArray(a.workload), "workload");
  record("utilization present", Array.isArray(a.utilization), "utilization");
  record("trend series present", Array.isArray(a.trend), "trend");
  record("rates computed", typeof a.rates?.completionPercent === "number", JSON.stringify(a.rates));
  record("source mix computed", typeof a.sourceMix?.online === "number", JSON.stringify(a.sourceMix));

  for (const period of ["daily", "weekly", "monthly"]) {
    const res = await req("GET", `/api/reports/${period}`, { token: admin.token });
    assertEq(`report ${period} ok`, res.status, 200);
    record(`report ${period} has totals`, !!res.json?.report?.totals, "totals");
  }

  const audit = await req("GET", "/api/admin/audit", { token: admin.token });
  assertEq("audit listing ok", audit.status, 200);
  record("audit rows exist", (audit.json.audit || []).length > 0, `${(audit.json.audit || []).length} rows`);

  const stats = await req("GET", "/api/admin/stats", { token: admin.token });
  assertEq("admin stats ok", stats.status, 200);
  record("stats includes todayQueue", !!stats.json?.stats?.todayQueue, "todayQueue");

  const settings = await req("GET", "/api/admin/settings", { token: admin.token });
  assertEq("settings listing ok", settings.status, 200);

  finish("Report checks");
};

main().catch((e) => { console.error(e.message); process.exit(1); });
