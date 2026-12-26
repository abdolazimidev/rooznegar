export const TZ = 'Asia/Tehran';

const _dtf = new Map();
function DTF(loc, opts) {
  const k = loc + '|' + JSON.stringify(opts);
  let f = _dtf.get(k);
  if (!f) { f = new Intl.DateTimeFormat(loc, opts); _dtf.set(k, f); }
  return f;
}

export const noon = (s) => new Date(s + 'T12:00:00Z');
export const toIso = (d) => d.toISOString().slice(0, 10);
export const addDays = (s, n) => { const d = noon(s); d.setUTCDate(d.getUTCDate() + n); return toIso(d); };
export const today = (tz = TZ) => DTF('en-CA', { timeZone: tz }).format(new Date());

export const weekStart = (s) => addDays(s, -((noon(s).getUTCDay() + 1) % 7));

const parts = (s, cal) => {
  const o = {};
  DTF('en-u-ca-' + cal + '-nu-latn', { timeZone: 'UTC', year: 'numeric', month: 'numeric', day: 'numeric' })
    .formatToParts(noon(s)).forEach((p) => {
      if (p.type === 'year' || p.type === 'relatedYear') o.y = +p.value;
      else if (p.type === 'month') o.m = +p.value;
      else if (p.type === 'day') o.d = +p.value;
    });
  return o;
};
export const jparts = (s) => parts(s, 'persian');
export const hparts = (s) => parts(s, 'islamic-civil');

export const faDigits = (x) => String(x).replace(/\d/g, (c) => '۰۱۲۳۴۵۶۷۸۹'[c]);
const nu = (digits) => (digits === 'fa' ? 'arabext' : 'latn');

export function fmt(s, cal, digits = 'fa', o = { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) {
  const loc = cal === 'en' ? 'en-US' : cal === 'hijri' ? 'fa-IR-u-ca-islamic-civil-nu-' + nu(digits) : 'fa-IR-u-ca-persian-nu-' + nu(digits);
  const f = DTF(loc, { ...o, timeZone: 'UTC' });
  if (cal === 'en') return f.format(noon(s));
  const g = {};
  f.formatToParts(noon(s)).forEach((p) => { if (p.type !== 'literal') g[p.type] = p.value; });
  const y = g.year ?? g.relatedYear;
  return (g.weekday ? g.weekday + '، ' : '') + [g.day, g.month, y].filter(Boolean).join(' ');
}

export const weekdayName = (s, cal) =>
  DTF(cal === 'en' ? 'en-US' : 'fa-IR', { weekday: 'long', timeZone: 'UTC' }).format(noon(s));

export function jMonth(ref) {
  const { y, m, d } = jparts(ref);
  const first = addDays(ref, -(d - 1));
  let len = 29;
  while (jparts(addDays(first, len)).m === m) len++;
  const lead = (noon(first).getUTCDay() + 1) % 7;
  const cells = Array.from({ length: lead }, () => null);
  for (let i = 0; i < len; i++) cells.push(addDays(first, i));
  return { y, m, first, len, cells };
}

export const jMonthName = (s) => DTF('fa-IR-u-ca-persian', { month: 'long', timeZone: 'UTC' }).format(noon(s));

export const seasonOf = (s) => { const m = jparts(s).m; return m <= 3 ? 'spring' : m <= 6 ? 'summer' : m <= 9 ? 'autumn' : 'winter'; };

export const gparts = (s) => ({ y: +s.slice(0, 4), m: +s.slice(5, 7), d: +s.slice(8, 10) });
export const mk = (y, m, d) => `${String(y).padStart(4, '0')}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
export const GMONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export function gMonth(ref) {
  const { y, m } = gparts(ref);
  const first = mk(y, m, 1);
  const len = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const lead = noon(first).getUTCDay();
  const cells = Array.from({ length: lead }, () => null);
  for (let i = 0; i < len; i++) cells.push(addDays(first, i));
  return { y, m, first, len, cells };
}
export const addMonthsG = (ref, n) => { const { y, m } = gparts(ref); const t = y * 12 + (m - 1) + n; return mk(Math.floor(t / 12), (t % 12) + 1, 1); };
export const addMonthsJ = (ref, n) => {
  const { y, m } = jparts(ref); const t = y * 12 + (m - 1) + n;
  let g = addDays(ref, n * 30);
  const want = { y: Math.floor(t / 12), m: (t % 12) + 1 };
  for (let i = 0; i < 80; i++) {
    const p = jparts(g); const cur = p.y * 12 + (p.m - 1);
    if (cur === t) return addDays(g, -(p.d - 1));
    g = addDays(g, cur < t ? 15 : -15);
  }
  return ref;
};

const _off = new Map();

export function zoneOffset(tz, at = new Date()) {
  const key = tz + ':' + Math.floor(at.getTime() / 36e5);
  if (_off.has(key)) return _off.get(key);
  const p = DTF('en-US', { timeZone: tz, timeZoneName: 'longOffset' }).formatToParts(at).find((x) => x.type === 'timeZoneName');
  const m = /GMT([+-])(\d{2}):?(\d{2})?/.exec(p ? p.value : '');
  const v = m ? (m[1] === '-' ? -1 : 1) * (+m[2] + (m[3] ? +m[3] / 60 : 0)) : 0;
  _off.set(key, v);
  return v;
}
export const clockIn = (tz, at = new Date(), sec = false) =>
  DTF('en-GB', { timeZone: tz, hour: '2-digit', minute: '2-digit', ...(sec ? { second: '2-digit' } : {}), hourCycle: 'h23' }).format(at);
