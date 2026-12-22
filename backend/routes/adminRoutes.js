// Mounted at /api/admin — admin only throughout.
const express = require("express");
const admin = require("../controllers/adminController");
const { protect, authorize } = require("../middleware/authMiddleware");
const validate = require("../middleware/validateMiddleware");
const {
  staffAccountRules, doctorExtraRules, settingRules, roleRules,
} = require("../validators/adminValidator");

const router = express.Router();
router.use(protect, authorize("admin"));

router.get("/stats", admin.stats);
router.get("/analytics", admin.analytics);
router.get("/reports", admin.report);

router.get("/users", admin.listUsers);
router.put("/users/:id/toggle", admin.toggleUser);
router.put("/users/:id/role", roleRules, validate, admin.changeRole);
router.put("/users/:id/password", [
  require("express-validator").body("newPassword").isLength({ min: 6 })
    .withMessage("New password must be at least 6 characters."),
], validate, admin.resetPassword);

router.post("/create-doctor", [...staffAccountRules, ...doctorExtraRules], validate, admin.createDoctor);
router.post("/create-receptionist", staffAccountRules, validate, admin.createReceptionist);
router.post("/create-patient", staffAccountRules, validate, admin.createPatient);

router.get("/settings", admin.getSettings);
router.put("/settings/:key", settingRules, validate, admin.updateSetting);

router.get("/audit", admin.listAudit);

module.exports = router;
