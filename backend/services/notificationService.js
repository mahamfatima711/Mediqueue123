// In-app notification creation. Emails are sent only by reminderService(handles the email-remainders)
//app-notification doctor<->patient
//save notification inside database for display inside mediqueue portal
const notificationRepository = require("../repositories/notificationRepository");
//payload:additional notification details
//type:type of notification
//userId:id of pateint to which notification is sent
const notify = async ({ userId, type, payload }) => {
  if (!userId) return null;
  return notificationRepository.saveNew({ user: { id: Number(userId) }, type, payload: payload || {} });
};

module.exports = { notify };
