// Growth.js — works out numbers like "+21.7%" between two periods
const growthPercent = (current = 0, previous = 0) => {
  if (!previous) return current > 0 ? 100 : 0; // nothing last time: any amount is 100% growth, no amount is 0%
  return Math.round(((current - previous) / previous) * 1000) / 10; // one decimal place
};

export default growthPercent;
