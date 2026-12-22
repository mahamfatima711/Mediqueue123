// Hourly reminder sweep: day-before in-app reminders, optional SMTP emails,
// and 90-day purge of read notifications. Failures never block booking flows.
const nodemailer = require("nodemailer");
const { addDaysLocal } = require("../utils/dateUtils");
const appointmentRepository = require("../repositories/appointmentRepository");
const notificationRepository = require("../repositories/notificationRepository");
const settingsRepository = require("../repositories/settingsRepository");

const sendEmail = async (toEmail, subject, text) => {
  if (!process.env.SMTP_HOST || !toEmail) return false;
  try {
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT || 587),
      secure: String(process.env.SMTP_SECURE || "false") === "true",
      auth: process.env.SMTP_USER
        ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
        : undefined,
    });
    await transporter.sendMail({ from: process.env.SMTP_FROM || "MediQueue <no-reply@mediqueue.local>", to: toEmail, subject, text });
    return true;
  } catch (err) {
    console.error("Reminder email failed:", err.message, "→", toEmail);
    return false;
  }
};

const runReminderSweep = async () => {
  const settingsRow = await settingsRepository.get("reminderLeadMinutes");
  const leadMinutes = Number(settingsRow?.value) || 24 * 60;
  const leadDays = Math.max(0, Math.round(leadMinutes / (24 * 60)));
  const targetDate = addDaysLocal(leadDays);

  const scheduled = (await appointmentRepository.listAll())
    .filter((a) => a.status === "scheduled" && a.appointmentDate === targetDate);
  const existing = await notificationRepository.listByType("appointment_reminder");
  const already = new Set(existing.map((n) => n.payload && n.payload.appointmentId).filter(Boolean));

  let created = 0;
  let emailed = 0;
  for (const appt of scheduled) {
    if (already.has(appt.id)) continue;
    const userId = appt.patient?.user?.id;
    if (!userId) continue;
    await notificationRepository.saveNew({
      user: { id: userId },
      type: "appointment_reminder",
      payload: {
        appointmentId: appt.id,
        doctorName: appt.doctor?.user?.name || "your doctor",
        date: appt.appointmentDate,
        time: String(appt.appointmentTime || "").slice(0, 5),
      },
    });
    created++;
    const email = appt.patient?.user?.email || "";
    if (email && !email.endsWith("@mediqueue.local")) {
      const sent = await sendEmail(
        email,
        `MediQueue reminder: appointment on ${appt.appointmentDate}`,
        `You have an appointment with Dr. ${appt.doctor?.user?.name || "your doctor"} on ${appt.appointmentDate} at ${String(appt.appointmentTime || "").slice(0, 5)}.`
      );
      if (sent) emailed++;
    }
  }

  const cutoff = new Date(Date.now() - 90 * 24 * 60 * 60 * 1000);
  const stale = await notificationRepository.staleReadBefore(cutoff);
  for (const row of stale) await notificationRepository.remove(row);

  return { targetDate, appointmentsSeen: scheduled.length, created, emailed, purged: stale.length };
};

module.exports = { runReminderSweep };
