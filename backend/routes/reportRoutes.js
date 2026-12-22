// Mounted at /api/reports — daily/weekly/monthly payloads (admin only).
const express = require("express");
const admin = require("../controllers/adminController");
const { protect, authorize } = require("../middleware/authMiddleware");

const router = express.Router();
router.use(protect, authorize("admin"));

router.get("/daily", (req, res, next) => { req.query.period = "daily"; return admin.report(req, res, next); });
router.get("/weekly", (req, res, next) => { req.query.period = "weekly"; return admin.report(req, res, next); });
router.get("/monthly", (req, res, next) => { req.query.period = "monthly"; return admin.report(req, res, next); });

module.exports = router;
