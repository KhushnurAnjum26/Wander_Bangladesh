// Helpers for "last N months" charts. Every month is returned, even a month with no data.
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export const clampMonths = (value, fallback, max = 24) => Math.min(Math.max(parseInt(value, 10) || fallback, 1), max);

// Oldest first: [{ year, month, label }, ...] ending with the current month
export const lastMonths = (count, now = new Date()) =>
  Array.from({ length: count }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - (count - 1 - i), 1);
    return { year: d.getFullYear(), month: d.getMonth() + 1, label: `${MONTHS[d.getMonth()]} ${d.getFullYear()}` };
  });

// First moment of the oldest month in the list
export const startOfSeries = (months) => new Date(months[0].year, months[0].month - 1, 1);

// rows come from an aggregate grouped by { year, month } in _id.
// pick(row) returns the numbers for that month; a month with no row gets `empty`.
export const fillSeries = (months, rows, pick, empty) =>
  months.map((m) => {
    const row = rows.find((r) => r._id.year === m.year && r._id.month === m.month);
    return { ...m, ...(row ? pick(row) : empty) };
  });

// +12.5 means 12.5% more than before. null when there is nothing to compare with.
export const percentChange = (current, previous) =>
  previous ? Math.round(((current - previous) / previous) * 1000) / 10 : null;

// Mongo expression: { year, month } of a date in Bangladesh time
export const dhakaMonth = (field) => ({ $dateToParts: { date: field, timezone: 'Asia/Dhaka' } });
