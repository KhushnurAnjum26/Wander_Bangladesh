// DateRange.js — start and end dates for this month, last month, the next 7 days, a year...

// offset 0 = this month, -1 = last month, 1 = next month
export const getMonthRange = (offset = 0, now = new Date()) => ({
  start: new Date(now.getFullYear(), now.getMonth() + offset, 1),
  end: new Date(now.getFullYear(), now.getMonth() + offset + 1, 1), // end is exclusive: use $lt
});

export const getYearRange = (year = new Date().getFullYear()) => ({
  start: new Date(year, 0, 1),
  end: new Date(year + 1, 0, 1),
});

// from now until 7 days later
export const getNextDaysRange = (days = 7, now = new Date()) => ({
  start: now,
  end: new Date(now.getTime() + days * 24 * 60 * 60 * 1000),
});

export const MONTH_LABELS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
