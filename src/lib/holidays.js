import { jparts, hparts, addDays, gparts, mk, noon } from './dates.js';
import { WORLD_DAYS } from './worldDays.js';
import IRAN from '../data/iran.json';
import WORLD from '../data/world.json';

const DATA_TEXT = Object.values(IRAN).flatMap((d) => d[1]).join('|');

const JALALI = [
  [1, 1, 'جشن نوروز', 1], [1, 2, 'عید نوروز', 1], [1, 3, 'عید نوروز', 1], [1, 4, 'عید نوروز', 1],
  [1, 12, 'روز جمهوری اسلامی', 1], [1, 13, 'روز طبیعت (سیزده‌به‌در)', 1],
  [1, 18, 'روز سلامتی'], [1, 20, 'روز ملی فناوری هسته‌ای'],
  [2, 1, 'روز بزرگداشت سعدی'], [2, 10, 'روز ملی خلیج فارس'], [2, 12, 'روز معلم'],
  [2, 25, 'روز بزرگداشت فردوسی'], [2, 28, 'روز بزرگداشت خیام'],
  [3, 3, 'آزادسازی خرمشهر'], [3, 14, 'رحلت امام خمینی', 1], [3, 15, 'قیام ۱۵ خرداد', 1],
  [4, 7, 'روز قوه‌ی قضاییه (هفت تیر)'], [4, 10, 'روز صنعت و معدن'],
  [5, 17, 'روز خبرنگار'], [5, 26, 'بازگشت آزادگان به میهن'],
  [6, 17, 'روز جهاد کشاورزی'], [6, 31, 'آغاز هفته‌ی دفاع مقدس'],
  [7, 7, 'روز آتش‌نشانی'], [7, 20, 'روز بزرگداشت حافظ'],
  [8, 13, 'روز دانش‌آموز'], [8, 24, 'روز کتاب و کتاب‌خوانی'],
  [9, 16, 'روز دانشجو'], 
  [10, 9, 'حماسه‌ی ۹ دی'], [10, 19, 'قیام مردم قم'],
  [11, 12, 'بازگشت امام خمینی'], [11, 22, 'پیروزی انقلاب اسلامی', 1],
  [12, 15, 'روز درختکاری'], [12, 29, 'ملی شدن صنعت نفت', 1]
];

const ANCIENT = [
  [1, 6, 'زادروز زرتشت پیامبر', 'زرتشت'], [1, 19, 'جشن فروردینگان', 'فروردینگان'],
  [2, 3, 'جشن اردیبهشتگان', 'اردیبهشتگان'], [3, 6, 'جشن خردادگان', 'خردادگان'], [4, 13, 'جشن تیرگان', 'تیرگان'], [5, 7, 'جشن امردادگان', 'امردادگان'],
  [6, 4, 'جشن شهریورگان', 'شهریورگان'], [7, 16, 'جشن مهرگان', 'مهرگان'], [8, 7, 'روز بزرگداشت کوروش بزرگ', 'کوروش'], [8, 10, 'جشن آبانگان', 'آبانگان'],
  [9, 9, 'جشن آذرگان', 'آذرگان'], [9, 30, 'شب یلدا؛ جشن چله', 'یلدا'], [10, 1, 'جشن دیگان (خرم‌روز)', 'دیگان'], [11, 2, 'جشن بهمنگان', 'بهمنگان'],
  [1, 1, 'آغاز بهار', 'آغاز بهار'], [4, 1, 'آغاز تابستان؛ انقلاب تابستانی (بلندترین روز سال)', 'انقلاب تابستانی'], [7, 1, 'آغاز پاییز؛ اعتدال پاییزی', 'اعتدال پاییزی'], [10, 1, 'آغاز زمستان', 'آغاز زمستان'],
  [11, 10, 'جشن سده', 'سده'], [11, 25, 'جشن مردگیران', 'مردگیران'], [12, 5, 'جشن سپندارمذگان (روز عشق ایرانی)', 'سپندارمذگان']
];

const HIJRI = [
  [1, 1, 'آغاز سال هجری قمری'], [1, 9, 'تاسوعای حسینی', 1], [1, 10, 'عاشورای حسینی', 1],
  [2, 20, 'اربعین حسینی', 1], [2, 28, 'رحلت پیامبر و شهادت امام حسن (ع)', 1], [2, 30, 'شهادت امام رضا (ع)', 1],
  [3, 17, 'میلاد پیامبر (ص) و امام صادق (ع)', 1],
  [6, 3, 'شهادت حضرت فاطمه (س)', 1],
  [7, 13, 'ولادت امام علی (ع) · روز پدر', 1], [7, 27, 'مبعث پیامبر اکرم (ص)', 1],
  [8, 3, 'ولادت امام حسین (ع) · روز پاسدار'], [8, 4, 'ولادت حضرت عباس (ع) · روز جانباز'], [8, 15, 'ولادت امام زمان (عج)', 1],
  [9, 1, 'آغاز ماه رمضان'], [9, 15, 'ولادت امام حسن (ع)'], [9, 21, 'شهادت امام علی (ع)', 1],
  [10, 1, 'عید سعید فطر', 1], [10, 2, 'تعطیل به مناسبت عید فطر', 1], [10, 25, 'شهادت امام صادق (ع)', 1],
  [11, 1, 'ولادت حضرت معصومه (س) · روز دختر'], [11, 11, 'ولادت امام رضا (ع)'],
  [12, 9, 'روز عرفه'], [12, 10, 'عید سعید قربان', 1], [12, 18, 'عید سعید غدیر خم', 1]
];

const GREG = [
  [1, 1, 'New Year’s Day', 1], [2, 14, 'Valentine’s Day'], [3, 8, 'International Women’s Day'],
  [3, 17, 'St Patrick’s Day'], [3, 20, 'International Day of Happiness'], [4, 1, 'April Fools’ Day'], [4, 22, 'Earth Day'],
  [5, 1, 'International Workers’ Day'], [6, 5, 'World Environment Day'], [7, 4, 'Independence Day (US)', 1],
  [10, 31, 'Halloween'], [12, 10, 'Human Rights Day'], [12, 24, 'Christmas Eve'],
  [12, 25, 'Christmas Day', 1], [12, 26, 'Boxing Day'], [12, 31, 'New Year’s Eve']
];

function nthWeekday(y, m, wd, n) {
  if (n > 0) { const f = new Date(Date.UTC(y, m - 1, 1)).getUTCDay(); return 1 + ((wd - f + 7) % 7) + (n - 1) * 7; }
  const last = new Date(Date.UTC(y, m, 0)); return last.getUTCDate() - ((last.getUTCDay() - wd + 7) % 7);
}
function easter(y) {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25),
    g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4,
    l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451),
    mo = Math.floor((h + l - 7 * m + 114) / 31), da = ((h + l - 7 * m + 114) % 31) + 1;
  return mk(y, mo, da);
}
function movable(y) {
  const E = easter(y);
  return {
    [mk(y, 1, nthWeekday(y, 1, 1, 3))]: ['Martin Luther King Jr. Day', 1],
    [mk(y, 5, nthWeekday(y, 5, 0, 2))]: ['Mother’s Day'],
    [mk(y, 5, nthWeekday(y, 5, 1, -1))]: ['Memorial Day (US)', 1],
    [mk(y, 6, nthWeekday(y, 6, 0, 3))]: ['Father’s Day'],
    [mk(y, 9, nthWeekday(y, 9, 1, 1))]: ['Labor Day (US)', 1],
    [mk(y, 11, nthWeekday(y, 11, 4, 4))]: ['Thanksgiving (US)', 1],
    [addDays(mk(y, 11, nthWeekday(y, 11, 4, 4)), 1)]: ['Black Friday'], [addDays(mk(y, 11, nthWeekday(y, 11, 4, 4)), 4)]: ['Cyber Monday'],
    [mk(y, 3, nthWeekday(y, 3, 6, -1))]: ['Earth Hour'],
    [addDays(E, -2)]: ['Good Friday', 1], [E]: ['Easter Sunday', 1], [addDays(E, 1)]: ['Easter Monday']
  };
}
const _mov = {};

export function eventsOn(s, opts = {}) {
  const { shift = 0, en = true, hijri = true } = opts;
  const out = [];
  const j = jparts(s);
  const day = hijri ? IRAN[s] : null;
  if (hijri) {
    if (day) {
      const [off, list] = day;
      list.forEach((title, i) => out.push({ kind: 'fa', title, off: !!off && i === 0 }));
      if (off && !list.length) out.push({ kind: 'fa', title: 'تعطیل رسمی', off: true });
      ANCIENT.forEach(([m, d, title, key]) => { if (m === j.m && d === j.d && !DATA_TEXT.includes(key)) out.push({ kind: 'fa', title, off: false }); });
    } else {
      ANCIENT.forEach(([m, d, title]) => { if (m === j.m && d === j.d) out.push({ kind: 'fa', title, off: false }); });
      JALALI.forEach(([m, d, title, off]) => { if (m === j.m && d === j.d) out.push({ kind: 'fa', title, off: !!off }); });
      const base = addDays(s, -shift);
      const h = hparts(base), hn = hparts(addDays(base, 1));
      HIJRI.forEach(([m, d, title, off]) => {
        const hit = m === h.m && (d === h.d || (d === 30 && h.d === 29 && hn.d === 1));
        if (hit) out.push({ kind: 'hijri', title, off: !!off });
      });
    }
  }
  if (en) {
    const g = gparts(s);
    const known = g.y >= 2026 && g.y <= 2028;
    if (known) (WORLD[s] || []).forEach(([title, sub]) => out.push({ kind: 'en', title, sub, off: false }));
    else {
      GREG.forEach(([m, d, title, off]) => { if (m === g.m && d === g.d) out.push({ kind: 'en', title, off: !!off }); });
      WORLD_DAYS.forEach(([m, d, title]) => { if (m === g.m && d === g.d && !out.some((e) => e.title === title)) out.push({ kind: 'en', title, off: false }); });
    }
    _mov[g.y] = _mov[g.y] || movable(g.y);
    const mv = _mov[g.y][s];
    if (mv && !(known && /Mother|Father|Easter|Good Friday/.test(mv[0]))) out.push({ kind: 'en', title: mv[0], off: !!mv[1] });
  }
  return out;
}

export const isFriday = (s) => noon(s).getUTCDay() === 5;
