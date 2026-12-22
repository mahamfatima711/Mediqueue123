// Mounted at /api/patients. Patients touch only their own rows; staff manage
// any patient with search + pagination.
const express = require("express");
const patient = require("../controllers/patientController");
const clinical = require("../controllers/clinicalController");
const { protect, authorize } = require("../middleware/authMiddleware");
const validate = require("../middleware/validateMiddleware");
const { patientProfileRules } = require("../validators/doctorValidator");

const router = express.Router();

router.get("/profile", protect, authorize("patient"), patient.getMyProfile);
router.put("/profile", protect, authorize("patient"), patientProfileRules, validate, patient.updateMyProfile);
router.get("/appointments", protect, authorize("patient"), patient.myAppointments);
router.get("/consultations", protect, authorize("patient"), patient.myConsultations);

// Doctor-scoped referral directory (static word precedes /:id).
router.get("/directory", protect, authorize("doctor"), patient.directory);

// Staff management surface.
router.get("/", protect, authorize("admin", "receptionist"), patient.listPatients);
router.post("/", protect, authorize("admin", "receptionist"), [
  require("express-validator").body("name").trim().notEmpty().withMessage("Name is required."),
], validate, patient.createPatient);
router.get("/:id/consultations", protect, authorize("patient", "admin", "receptionist"), patient.getConsultationsForId);
router.get("/:id/prescriptions", protect, authorize("patient", "admin", "receptionist", "doctor"), clinical.listPrescriptionsForPatient);
router.get("/:id/referrals", protect, authorize("admin", "receptionist"), patient.listReferralsForId);
router.get("/:id", protect, authorize("admin", "receptionist", "doctor"), patient.getPatient);
router.put("/:id", protect, authorize("admin", "receptionist"), patientProfileRules, validate, patient.updatePatient);
router.delete("/:id", protect, authorize("admin"), patient.deletePatient);

module.exports = router;
