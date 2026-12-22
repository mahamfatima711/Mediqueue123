// Runs every integration check in order; stops at the first failing suite so
// the console stays readable. Requires a live seeded server on MQ_BASE.
const { spawnSync } = require("child_process");
const path = require("path");

const suites = ["roleCheck.js", "slotCheck.js", "queueCheck.js", "lifecycleCheck.js", "clinicalCheck.js", "reportCheck.js"];

let failed = false;
for (const suite of suites) {
  console.log(`\n=== ${suite} ===`);
  const result = spawnSync(process.execPath, [path.join(__dirname, suite)], { stdio: "inherit" });
  if (result.status !== 0) {
    failed = true;
    console.error(`Suite failed: ${suite}`);
    break;
  }
}

process.exit(failed ? 1 : 0);
