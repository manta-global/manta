// Days as 'YYYY-MM-DD'. They have no time zone, so a design can count them.
const DAY = 86400000;
const at = key => Date.parse(`${key}T00:00:00Z`);
export const addDays = (key, n) =>
  new Date(at(key) + n * DAY).toISOString().slice(0, 10);
export const daysBetween = (a, b) => Math.round((at(b) - at(a)) / DAY);
