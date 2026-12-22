// Date/time helpers shared across services. All dates are local-time
// YYYY-MM-DD strings, which is what patients and doctors mean by "today".
const pad = (n) => String(n).padStart(2, "0");

const todayLocal = () => {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

const addDaysLocal = (days) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

const nowHM = () => {
  const d = new Date();
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

const toMinutes = (t) => {
  const [h, m] = String(t || "0:0").split(":");
  return parseInt(h, 10) * 60 + parseInt(m || 0, 10);
};

const weekdayOf = (dateStr) => new Date(`${dateStr}T00:00:00`).getDay();

const periodRange = (period, anchorStr) => {
  const anchor = anchorStr && /^\d{4}-\d{2}-\d{2}$/.test(anchorStr) ? anchorStr : todayLocal();
  const [y, m] = anchor.split("-").map(Number);
  if (period === "daily") return { from: anchor, to: anchor, anchor };
  if (period === "weekly") {
    const end = new Date(`${anchor}T00:00:00Z`);
    const start = new Date(end.getTime() - 6 * 86400000);
    return {
      from: `${start.getUTCFullYear()}-${pad(start.getUTCMonth() + 1)}-${pad(start.getUTCDate())}`,
      to: anchor,
      anchor,
    };
  }
  const lastDay = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return { from: `${y}-${pad(m)}-01`, to: `${y}-${pad(m)}-${pad(lastDay)}`, anchor };
};

const inRange = (dateStr, range) => !!dateStr && dateStr >= range.from && dateStr <= range.to;

module.exports = { pad, todayLocal, addDaysLocal, nowHM, toMinutes, weekdayOf, periodRange, inRange };
