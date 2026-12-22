// Notification reads/marks for the authenticated user's bell.
const { HttpError } = require("../utils/httpError");
const notificationRepository = require("../repositories/notificationRepository");

const listMine = async ({ actor }) => {
  const rows = await notificationRepository.listForUser(actor.id);
  return { unread: rows.filter((n) => !n.isRead).length, notifications: rows };
};

const markRead = async ({ actor, notificationId }) => {
  const row = await notificationRepository.findByIdAndUser(notificationId, actor.id);
  if (!row) throw new HttpError(404, "Notification not found.");
  row.isRead = true;
  return notificationRepository.save(row);
};

const markAllRead = ({ actor }) => notificationRepository.markAllReadForUser(actor.id);

module.exports = { listMine, markRead, markAllRead };
