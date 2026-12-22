// Mounted at /api/reception — front-desk only (receptionist + admin).
const express = require("express");
const reception = require("../controllers/receptionController");
const { protect, authorize } = require("../middleware/authMiddleware");
const validate = require("../middleware/validateMiddleware");
const { walkInRules, staffBookRules } = require("../validators/queueValidator");

const router = express.Router();
router.use(protect, authorize("receptionist", "admin"));

router.post("/walk-in", walkInRules, validate, reception.walkIn);
router.post("/book", staffBookRules, validate, reception.bookForPatient);
router.post("/:appointmentId/checkin", reception.checkIn);
router.get("/dashboard", reception.dashboard);

module.exports = router;
