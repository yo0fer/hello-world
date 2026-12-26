// Dates are plain ISO strings ("2026-09-28", "2026-09-28T14:05") in the client's local time.
// Nothing here touches the machine's clock or time zone, so a simulation reads the same everywhere.

const DAY = 86400000;
const ms = (iso) => Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10));
const iso = (t) => new Date(t).toISOString().slice(0, 10);

export const addDays = (d, n) => iso(ms(d) + n * DAY);
export const diffDays = (from, to) => Math.round((ms(to.slice(0, 10)) - ms(from.slice(0, 10))) / DAY);
export const dow = (d) => new Date(ms(d)).getUTCDay();
export const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const dayName = (d) => DAYS[dow(d)];
export const isWeekend = (d) => dow(d) === 0 || dow(d) === 6;
export const monthKey = (d) => d.slice(0, 7);
export const monthName = (key) => `${MONTHS[+key.slice(5, 7) - 1]} ${key.slice(0, 4)}`;

export function eachDay(start, end) {
  const out = [];
  for (let d = start; d < end; d = addDays(d, 1)) out.push(d);
  return out;
}

const two = (n) => String(n).padStart(2, '0');
export const clock = (minutes) => `${two(Math.floor(minutes / 60) % 24)}:${two(Math.floor(minutes) % 60)}`;
/** Join a date and minutes after midnight; minutes may run past the day. */
export const at = (d, minutes) => {
  const whole = Math.floor(minutes);
  return `${addDays(d, Math.floor(whole / 1440))}T${clock(((whole % 1440) + 1440) % 1440)}`;
};
export const dateOf = (dt) => dt.slice(0, 10);
export const minutesOf = (dt) => +dt.slice(11, 13) * 60 + +dt.slice(14, 16);
export const hoursBetween = (a, b) => (ms(dateOf(b)) - ms(dateOf(a))) / 3600000 + (minutesOf(b) - minutesOf(a)) / 60;
export const plusHours = (dt, h) => at(dateOf(dt), minutesOf(dt) + h * 60);

export const niceDate = (d) => `${dayName(d).slice(0, 3)}, ${MONTHS[+d.slice(5, 7) - 1].slice(0, 3)} ${+d.slice(8, 10)}`;
export const longDate = (d) => `${MONTHS[+d.slice(5, 7) - 1]} ${+d.slice(8, 10)}, ${d.slice(0, 4)}`;
export const niceTime = (dt) => {
  const h = +dt.slice(-5, -3), m = dt.slice(-2);
  return `${h % 12 || 12}${m === '00' ? '' : ':' + m} ${h < 12 ? 'am' : 'pm'}`;
};
