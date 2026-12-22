const notificationListService = require("../services/notificationServiceList");
const asyncHandler = require("../utils/asyncHandler");

exports.listMine = asyncHandler(async (req, res) => {
  res.json({ success: true, ...(await notificationListService.listMine({ actor: req.user })) });
});

exports.markRead = asyncHandler(async (req, res) => {
  res.json({ success: true, notification: await notificationListService.markRead({
    actor: req.user, notificationId: req.params.id }) });
});

exports.markAllRead = asyncHandler(async (req, res) => {
  await notificationListService.markAllRead({ actor: req.user });
  res.json({ success: true, message: "All notifications marked read." });
});
