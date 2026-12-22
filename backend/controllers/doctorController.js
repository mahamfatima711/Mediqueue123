const doctorService = require("../services/doctorService");
const doctorScheduleService = require("../services/doctorScheduleService");
const consultationService = require("../services/consultationService");
const asyncHandler = require("../utils/asyncHandler");

exports.listDoctors = asyncHandler(async (req, res) => {
  const doctors = await doctorService.listDirectory({ departmentId: req.query.department });
  res.json({ success: true, count: doctors.length, doctors });
});

exports.getDoctor = asyncHandler(async (req, res) => {
  res.json({ success: true, doctor: await doctorService.getDoctor(req.params.id) });
});

exports.ratings = asyncHandler(async (req, res) => {
  res.json({ success: true, ratings: await require("../services/feedbackService").ratingsForAllDoctors() });
});

exports.ratingOf = asyncHandler(async (req, res) => {
  res.json({ success: true, rating: await require("../services/feedbackService").ratingForDoctor(req.params.id) });
});

exports.myProfile = asyncHandler(async (req, res) => {
  res.json({ success: true, ...(await doctorService.myProfile(req.user.id)) });
});

exports.updateMyProfile = asyncHandler(async (req, res) => {
  res.json({ success: true, message: "Profile updated successfully.",
    doctor: await doctorService.updateMyProfile({ userId: req.user.id, patch: req.body }) });
});

exports.myAppointments = asyncHandler(async (req, res) => {
  res.json({ success: true, appointments: await doctorService.myAppointments(req.user.id) });
});

exports.myWorkload = asyncHandler(async (req, res) => {
  res.json({ success: true, workload: await doctorService.myWorkload(req.user.id) });
});

exports.dailyAppointments = asyncHandler(async (req, res) => {
  const date = req.query.date || require("../utils/dateUtils").todayLocal();
  res.json({ success: true, date, appointments: await require("../services/appointmentService")
    .doctorDailyAppointments({ actor: req.user, date }) });
});

exports.availableSlots = asyncHandler(async (req, res) => {
  const { doctor, slots } = await doctorScheduleService.availableSlots({
    doctorId: req.params.id,
    date: req.query.date,
    excludeAppointmentId: req.query.excludeAppointmentId,
  });
  res.json({ success: true, doctor: { id: doctor.id, name: doctor.user?.name, durationMinutes: doctor.consultationDurationMinutes }, slots });
});

exports.patientHistory = asyncHandler(async (req, res) => {
  const history = await consultationService.doctorPatientHistory({
    actor: req.user, doctorId: req.params.id, patientId: req.query.patientId,
  });
  res.json({ success: true, count: history.length, history });
});

// ── schedule / leave / blocks ──
exports.getSchedule = asyncHandler(async (req, res) => {
  res.json({ success: true, ...(await doctorScheduleService.listSchedule({ actor: req.user, doctorId: req.params.id })) });
});

exports.replaceSchedule = asyncHandler(async (req, res) => {
  const result = await doctorScheduleService.replaceSchedule({
    actor: req.user, doctorId: req.params.id, windows: req.body.windows,
  });
  res.json({ success: true, message: "Weekly schedule saved. Affected appointments listed for rescheduling.", ...result });
});

exports.listLeave = asyncHandler(async (req, res) => {
  res.json({ success: true, leave: await doctorScheduleService.listLeave({ actor: req.user, doctorId: req.params.id }) });
});

exports.createLeave = asyncHandler(async (req, res) => {
  const result = await doctorScheduleService.createLeave({ actor: req.user, doctorId: req.params.id, ...req.body });
  res.status(201).json({ success: true, message: "Leave recorded; affected appointments listed for rescheduling.", ...result });
});

exports.deleteLeave = asyncHandler(async (req, res) => {
  await doctorScheduleService.deleteLeave({ actor: req.user, doctorId: req.params.id, leaveId: req.params.leaveId });
  res.json({ success: true, message: "Leave entry removed." });
});

exports.listBlocks = asyncHandler(async (req, res) => {
  res.json({ success: true, blocks: await doctorScheduleService.listBlocks({ actor: req.user, doctorId: req.params.id }) });
});

exports.createBlock = asyncHandler(async (req, res) => {
  const result = await doctorScheduleService.createBlock({ actor: req.user, doctorId: req.params.id, ...req.body });
  res.status(201).json({ success: true, message: "Schedule block recorded; affected appointments listed for rescheduling.", ...result });
});

exports.deleteBlock = asyncHandler(async (req, res) => {
  await doctorScheduleService.deleteBlock({ actor: req.user, doctorId: req.params.id, blockId: req.params.blockId });
  res.json({ success: true, message: "Schedule block removed." });
});

// ── admin management ──
exports.createDoctorAccount = asyncHandler(async (req, res) => {
  const doctor = await doctorService.createDoctorAccount({ actor: req.user, ...req.body });
  res.status(201).json({ success: true, message: `Doctor account created. Login: ${req.body.email} / ${req.body.password}`, doctor });
});

exports.createDoctorProfileForUser = asyncHandler(async (req, res) => {
  const doctor = await doctorService.createDoctorProfileForUser({ actor: req.user, ...req.body });
  res.status(201).json({ success: true, message: "Doctor profile created.", doctor });
});

exports.updateDoctor = asyncHandler(async (req, res) => {
  res.json({ success: true, message: "Doctor updated.",
    doctor: await doctorService.updateDoctorAsAdmin({ actor: req.user, doctorId: req.params.id, patch: req.body }) });
});
