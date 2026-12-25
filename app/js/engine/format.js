// Numbers as a business owner would read them.

const group = (n) => Math.abs(Math.round(n)).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
export const num = (n, places = 0) => {
  if (n == null || Number.isNaN(n)) return '–';
  if (!places) return (n < 0 && Math.round(n) !== 0 ? '-' : '') + group(n);
  const [whole, part] = Math.abs(n).toFixed(places).split('.');
  return (n < 0 ? '-' : '') + whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',') + '.' + part;
};
export const money = (n, places = 0) => {
  if (n == null || Number.isNaN(n)) return '–';
  const figure = num(Math.abs(n), places);
  return (n < 0 && /[1-9]/.test(figure) ? '-$' : '$') + figure;
};
/** Rounded the way people talk: $12,400 not $12,437. */
export const about = (n) => {
  const size = Math.abs(n);
  const step = size >= 20000 ? 1000 : size >= 2000 ? 100 : size >= 200 ? 10 : 1;
  return money(Math.round(n / step) * step);
};
export const pct = (x, places = 0) => (x == null || Number.isNaN(x) ? '–' : (x * 100).toFixed(places) + '%');
export const plural = (n, one, many = one + 's') => `${num(n)} ${n === 1 ? one : many}`;
export const list = (items, and = 'and') => items.length < 2 ? items.join('') : items.length === 2 ? `${items[0]} ${and} ${items[1]}` : `${items.slice(0, -1).join(', ')}, ${and} ${items[items.length - 1]}`;
export const median = (xs) => {
  if (!xs.length) return 0;
  const s = [...xs].sort((a, b) => a - b), m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};
export const mean = (xs) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
export const sum = (xs, f = (x) => x) => xs.reduce((a, x) => a + f(x), 0);
export const round2 = (n) => Math.round(n * 100) / 100;
/** A plain number with just enough decimals to be useful. */
export const niceNumber = (n) => (n == null || Number.isNaN(n) ? '–' : num(n, Number.isInteger(n) || Math.abs(n) >= 100 ? 0 : 1).replace(/\.0$/, ''));
