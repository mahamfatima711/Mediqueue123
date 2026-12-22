// Mounted at /api/prescriptions.
const express = require("express");
const clinical = require("../controllers/clinicalController");
const { protect, authorize } = require("../middleware/authMiddleware");
const validate = require("../middleware/validateMiddleware");
const { prescriptionRules, medicineRules } = require("../validators/appointmentValidator");

const router = express.Router();

router.post("/", protect, authorize("doctor", "admin"), prescriptionRules, validate, clinical.createPrescription);
router.get("/:id", protect, clinical.getPrescription);
router.post("/:id/medicines", protect, authorize("doctor", "admin"), medicineRules, validate, clinical.addMedicine);
router.put("/:id/medicines/:medicineId", protect, authorize("doctor", "admin"), medicineRules, validate, clinical.updateMedicine);
router.delete("/:id/medicines/:medicineId", protect, authorize("doctor", "admin"), clinical.deleteMedicine);

module.exports = router;
