// Mounted at /api/appointments. Parameterized sub-actions precede GET /:id.
const express = require("express");
const appointment = require("../controllers/appointmentController");
const { protect, authorize } = require("../middleware/authMiddleware");
const validate = require("../middleware/validateMiddleware");
const {
  bookRules, rescheduleRules, cancelRules, statusRules, notesRules,
  consultationRules, followUpRules, feedbackRules, prescriptionRules,
} = require("../validators/appointmentValidator");

const router = express.Router();

router.post("/", protect, authorize("patient"), bookRules, validate, appointment.book);

router.get("/", protect, authorize("admin", "receptionist"), appointment.listAppointments);

router.patch("/:id/reschedule", protect, authorize("patient", "receptionist", "admin"),
  rescheduleRules, validate, appointment.reschedule);
router.patch("/:id/status", protect, authorize("doctor"), statusRules, validate, appointment.updateStatus);
router.patch("/:id/cancel", protect, authorize("patient", "receptionist", "admin"),
  cancelRules, validate, appointment.cancel);
router.put("/:id/notes", protect, authorize("doctor"), notesRules, validate, appointment.saveNotes);

router.get("/:id/consultation", protect, appointment.getConsultationBundle);
router.post("/:id/consultation", protect, authorize("doctor", "admin"),
  consultationRules, validate, appointment.createConsultation);
router.post("/:id/prescription", protect, authorize("doctor", "admin"),
  prescriptionRules, validate, appointment.savePrescriptionFromAppointment);
router.post("/:id/follow-up", protect, authorize("doctor", "admin"),
  followUpRules, validate, appointment.createFollowUp);

router.get("/:id/feedback", protect, authorize("patient"), appointment.getFeedback);
router.post("/:id/feedback", protect, authorize("patient"),
  feedbackRules, validate, appointment.submitFeedback);

router.get("/:id", protect, appointment.getAppointment);

module.exports = router;
