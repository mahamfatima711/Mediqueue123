// Mounted at /api/notifications — any authenticated role.
const express = require("express");
const notification = require("../controllers/notificationController");
const { protect } = require("../middleware/authMiddleware");

const router = express.Router();

router.get("/", protect, notification.listMine);
router.patch("/:id/read", protect, notification.markRead);
router.patch("/read-all", protect, notification.markAllRead);

module.exports = router;
