// Mounted at /api/queue.
const express = require("express");
const queue = require("../controllers/queueController");
const { protect, authorize } = require("../middleware/authMiddleware");
const validate = require("../middleware/validateMiddleware");
const { stageRules, priorityRules, checkinRules } = require("../validators/queueValidator");

const router = express.Router();

router.post("/checkin", protect, authorize("patient"), checkinRules, validate, queue.checkIn);
router.get("/my", protect, authorize("patient"), queue.myQueue);
router.get("/slots", protect, queue.availableSlots);
router.get("/department/:departmentId", protect, authorize("doctor", "receptionist", "admin"), queue.departmentQueue);
router.get("/doctor/:doctorId", protect, authorize("doctor", "receptionist", "admin"), queue.doctorQueue);

router.patch("/:id/stage", protect, authorize("doctor", "receptionist", "admin"), stageRules, validate, queue.setStage);
router.patch("/:id/priority", protect, authorize("receptionist", "admin"), priorityRules, validate, queue.setPriority);
router.patch("/:id/call", protect, authorize("doctor", "receptionist", "admin"), queue.callPatient);
router.patch("/:id/start", protect, authorize("doctor", "receptionist", "admin"), queue.startConsultation);
router.patch("/:id/complete", protect, authorize("doctor", "receptionist", "admin"), queue.completePatient);
router.patch("/no-show/:id", protect, authorize("doctor", "receptionist", "admin"), queue.noShowPatient);

module.exports = router;
