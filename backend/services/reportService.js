// Daily/weekly/monthly printable reports derived from the shared analytics
// computation so reports and dashboards can never disagree.
const { periodRange } = require("../utils/dateUtils");
const analyticsService = require("./analyticsService");
const feedbackRepository = require("../repositories/feedbackRepository");

const buildReport = async (period, anchor) => {
  const valid = ["daily", "weekly", "monthly"].includes(period) ? period : "daily";
  const analytics = await analyticsService.computeAnalytics(valid, anchor);
  const range = periodRange(valid, anchor);

  const perDoctor = analytics.workload.map((w) => ({
    name: w.name,
    department: w.department,
    booked: w.booked,
    completed: w.completed,
    noShows: w.noShows,
    cancelled: w.cancelled,
    averageWaitMinutes: analytics.waitingTime.byDoctor.find((d) => d.name === w.name)?.averageMinutes ?? null,
    feedbackAverage: w.feedback?.average ?? null,
  }));

  const perDepartment = analytics.utilization.map((u) => ({
    name: u.name,
    appointments: analytics.workload
      .filter((w) => w.department === u.name)
      .reduce((s, w) => s + w.booked, 0),
    completed: analytics.workload
      .filter((w) => w.department === u.name)
      .reduce((s, w) => s + w.completed, 0),
    noShows: analytics.workload
      .filter((w) => w.department === u.name)
      .reduce((s, w) => s + w.noShows, 0),
    utilizationPercent: u.utilizationPercent,
  }));

  return {
    report: {
      period: valid,
      from: range.from,
      to: range.to,
      anchor: range.anchor,
      totals: analytics.totals,
      rates: analytics.rates,
      sourceMix: analytics.sourceMix,
      averageWaitMinutes: analytics.waitingTime.overall.averageMinutes,
      averageConsultationMinutes: analytics.waitingTime.averageConsultationMinutes,
      feedback: await feedbackRepository.averageForAll(),
      perDoctor,
      perDepartment,
    },
  };
};

module.exports = { buildReport };
