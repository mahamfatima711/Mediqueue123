// Mounted at /api/departments. Reads are public; writes are admin-only.
const express = require("express");
const department = require("../controllers/departmentController");
const { protect, authorize } = require("../middleware/authMiddleware");
const validate = require("../middleware/validateMiddleware");
const { departmentRules, clinicRules } = require("../validators/adminValidator");

const router = express.Router();

router.get("/", department.listDepartments);
router.get("/:id", department.getDepartment);
router.get("/:id/stats", protect, authorize("admin"), department.departmentStats);
router.get("/:id/clinics", department.listClinics);

router.post("/", protect, authorize("admin"), departmentRules, validate, department.createDepartment);
router.put("/:id", protect, authorize("admin"), department.updateDepartment);
router.delete("/:id", protect, authorize("admin"), department.deleteDepartment);
router.post("/:id/clinics", protect, authorize("admin"), clinicRules, validate, department.createClinic);
router.put("/:id/clinics/:clinicId", protect, authorize("admin"), clinicRules, validate, department.updateClinic);
router.delete("/:id/clinics/:clinicId", protect, authorize("admin"), department.deleteClinic);

module.exports = router;
