// Mounted at /api/doctors. Static paths precede /:id so words are never
// parsed as ids.
const express = require("express");
const doctor = require("../controllers/doctorController");
const { protect, authorize } = require("../middleware/authMiddleware");
const validate = require("../middleware/validateMiddleware");
const { profileRules, scheduleRules, leaveRules, blockRules } = require("../validators/doctorValidator");

const router = express.Router();

router.get("/ratings", doctor.ratings);
router.get("/profile", protect, authorize("doctor"), doctor.myProfile);
router.put("/profile", protect, authorize("doctor"), profileRules, validate, doctor.updateMyProfile);
router.get("/appointments", protect, authorize("doctor"), doctor.myAppointments);
router.get("/workload", protect, authorize("doctor"), doctor.myWorkload);
router.get("/daily-appointments", protect, authorize("doctor", "admin"), doctor.dailyAppointments);
router.get("/follow-ups", protect, authorize("doctor"), require("../controllers/clinicalController").doctorFollowUps);

router.get("/:id/appointments", protect, authorize("doctor"), doctor.myAppointments);
router.get("/:id/patient-history", protect, authorize("doctor", "admin"), doctor.patientHistory);
router.get("/:id/schedule", protect, authorize("doctor", "admin", "receptionist"), doctor.getSchedule);
router.put("/:id/schedule", protect, authorize("doctor", "admin"), scheduleRules, validate, doctor.replaceSchedule);
router.get("/:id/leave", protect, authorize("doctor", "admin", "receptionist"), doctor.listLeave);
router.post("/:id/leave", protect, authorize("doctor", "admin"), leaveRules, validate, doctor.createLeave);
router.delete("/:id/leave/:leaveId", protect, authorize("doctor", "admin"), doctor.deleteLeave);
router.get("/:id/blocks", protect, authorize("doctor", "admin", "receptionist"), doctor.listBlocks);
router.post("/:id/blocks", protect, authorize("doctor", "admin"), blockRules, validate, doctor.createBlock);
router.delete("/:id/blocks/:blockId", protect, authorize("doctor", "admin"), doctor.deleteBlock);
router.get("/:id/slots", doctor.availableSlots);
router.get("/:id/rating", doctor.ratingOf);

router.get("/:id", doctor.getDoctor);
router.get("/", doctor.listDoctors);

router.post("/", protect, authorize("admin"), profileRules, validate, doctor.createDoctorProfileForUser);
router.put("/:id", protect, authorize("admin"), profileRules, validate, doctor.updateDoctor);

module.exports = router;
