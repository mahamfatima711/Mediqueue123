// Period analytics: doctor workload, waiting-time distribution, department
// utilization, status rates, walk-in mix, and daily trend series.
const { periodRange, inRange } = require("../utils/dateUtils");
const analyticsRepository = require("../repositories/analyticsRepository");
const feedbackRepository = require("../repositories/feedbackRepository");

const minutesBetween = (a, b) =>
  a && b ? Math.max(0, (new Date(b).getTime() - new Date(a).getTime()) / 60000) : null;

const average = (values) =>
  values.length ? Math.round((values.reduce((s, v) => s + v, 0) / values.length) * 10) / 10 : null;

const percentile = (values, p) => {
  if (!values.length) return null;
  const sorted = [...values].sort((x, y) => x - y);
  return Math.round(sorted[Math.min(sorted.length - 1, Math.floor(p * (sorted.length - 1)))] * 10) / 10;
};

const durationOf = (doctor) => {
  const d = Number(doctor?.consultationDurationMinutes);
  return Number.isFinite(d) && d > 0 ? d : 30;
};

const computeAnalytics = async (period, anchorStr) => {
  const validPeriod = ["daily", "weekly", "monthly"].includes(period) ? period : "monthly";
  const range = periodRange(validPeriod, anchorStr);

  const [appointments, queueEntries, doctors, departments, consultations, feedbackRows] = await Promise.all([
    analyticsRepository.loadAppointments(),
    analyticsRepository.loadQueueEntries(),
    analyticsRepository.loadDoctors(),
    analyticsRepository.loadDepartments(),
    analyticsRepository.loadConsultations(),
    feedbackRepository.listAll(),
  ]);

  const scoped = appointments.filter((a) => inRange(a.appointmentDate, range));
  const entryDate = (e) => e.queue?.queueDate || null;
  const scopedQueue = queueEntries.filter((e) => inRange(entryDate(e), range));

  const count = (rows, status) => rows.filter((r) => r.status === status).length;

  // Doctor workload.
  const workload = doctors.map((doc) => {
    const mine = scoped.filter((a) => Number(a.doctor?.id) === Number(doc.id));
    const workingDays = new Set(mine.map((a) => a.appointmentDate)).size;
    const doctorConsultations = consultations.filter(
      (c) => Number(c.doctor?.id) === Number(doc.id) &&
        inRange(String(c.createdAt).slice(0, 10), range)
    );
    const ratings = feedbackRows.filter(
      (f) => Number(f.appointment?.doctor?.id) === Number(doc.id)
    );
    return {
      doctorId: doc.id,
      name: doc.user?.name || `Doctor #${doc.id}`,
      department: doc.department?.name || null,
      booked: mine.length,
      completed: count(mine, "completed"),
      noShows: count(mine, "no_show"),
      cancelled: count(mine, "cancelled"),
      consultations: doctorConsultations.length,
      consultationsPerWorkingDay: workingDays
        ? Math.round((count(mine, "completed") / workingDays) * 10) / 10 : 0,
      feedback: ratings.length
        ? { average: average(ratings.map((f) => Number(f.rating))), count: ratings.length }
        : { average: null, count: 0 },
    };
  });

  // Waiting + consultation durations.
  const waitOf = (q) => minutesBetween(q.checkedInAt, q.calledAt || q.completedAt);
  const consultOf = (q) => minutesBetween(q.consultStartedAt, q.completedAt);
  const waits = scopedQueue.map(waitOf).filter((v) => v !== null);
  const consults = scopedQueue.map(consultOf).filter((v) => v !== null && v <= 240);
  const waitByDoctor = {};
  const waitByDept = {};
  scopedQueue.forEach((q) => {
    const w = waitOf(q);
    if (w === null) return;
    const docName = q.doctor?.user?.name || `Doctor #${q.doctor?.id}`;
    (waitByDoctor[docName] = waitByDoctor[docName] || []).push(w);
    const dept = q.doctor?.department?.name || "Unassigned";
    (waitByDept[dept] = waitByDept[dept] || []).push(w);
  });

  const waitingTime = {
    overall: {
      averageMinutes: average(waits),
      p90Minutes: percentile(waits, 0.9),
      samples: waits.length,
    },
    averageConsultationMinutes: average(consults),
    byDoctor: Object.entries(waitByDoctor).map(([name, vals]) => ({
      name, averageMinutes: average(vals), p90Minutes: percentile(vals, 0.9),
    })),
    byDepartment: Object.entries(waitByDept).map(([name, vals]) => ({
      name, averageMinutes: average(vals),
    })),
  };

  // Department utilization: delivered minutes vs scheduled capacity minutes.
  const utilization = departments.map((dept) => {
    const ids = new Set(
      doctors.filter((d) => Number(d.department?.id) === Number(dept.id)).map((d) => Number(d.id))
    );
    const delivered = scopedQueue
      .filter((q) => ids.has(Number(q.doctor?.id)) && q.consultStartedAt && q.completedAt)
      .reduce((s, q) => s + Math.min(240, minutesBetween(q.consultStartedAt, q.completedAt) || 0), 0);
    const capacity = scoped
      .filter((a) => ids.has(Number(a.doctor?.id)) && a.status !== "cancelled")
      .reduce((s, a) => s + durationOf(a.doctor), 0);
    return {
      departmentId: dept.id,
      name: dept.name,
      deliveredMinutes: Math.round(delivered),
      scheduledCapacityMinutes: capacity,
      utilizationPercent: capacity > 0 ? Math.round((delivered / capacity) * 1000) / 10 : 0,
    };
  });

  // Rates, mix, and trend series.
  const rates = {
    completionPercent: scoped.length ? Math.round((count(scoped, "completed") / scoped.length) * 1000) / 10 : 0,
    noShowPercent: scoped.length ? Math.round((count(scoped, "no_show") / scoped.length) * 1000) / 10 : 0,
    cancellationPercent: scoped.length ? Math.round((count(scoped, "cancelled") / scoped.length) * 1000) / 10 : 0,
  };
  const sourceMix = {
    walkIn: scoped.filter((a) => a.source === "walk_in").length,
    online: scoped.filter((a) => a.source === "online").length,
  };

  const byDay = {};
  scoped.forEach((a) => {
    const d = a.appointmentDate;
    byDay[d] = byDay[d] || { date: d, total: 0, completed: 0, cancelled: 0, noShows: 0 };
    byDay[d].total++;
    if (a.status === "completed") byDay[d].completed++;
    if (a.status === "cancelled") byDay[d].cancelled++;
    if (a.status === "no_show") byDay[d].noShows++;
  });
  const trend = Object.values(byDay).sort((a, b) => a.date.localeCompare(b.date));

  return {
    period: validPeriod,
    from: range.from,
    to: range.to,
    anchor: range.anchor,
    totals: {
      appointments: scoped.length,
      scheduled: count(scoped, "scheduled"),
      completed: count(scoped, "completed"),
      cancelled: count(scoped, "cancelled"),
      noShows: count(scoped, "no_show"),
    },
    rates,
    sourceMix,
    workload,
    waitingTime,
    utilization,
    trend,
    feedback: await feedbackRepository.averageForAll(),
  };
};

module.exports = { computeAnalytics };
