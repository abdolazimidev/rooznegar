import { get } from 'svelte/store';
import { week, wdone, locked, weekOf, prevWeek, brushes } from './store.js';
import { noon, weekStart } from './dates.js';
import { EXTRA_ICONS } from './icons.js';

export const WEEKDAYS = ['شنبه', 'یکشنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنج‌شنبه', 'جمعه'];

export const PALETTE = ['#EF4444', '#F97316', '#F59E0B', '#EAB308', '#84CC16', '#22C55E', '#10B981', '#14B8A6', '#06B6D4', '#3B82F6',
  '#6366F1', '#8B5CF6', '#D946EF', '#EC4899', '#9D174D', '#92400E', '#64748B', '#334155'];

export const ICON_CHOICES = [...new Set(['briefcase', 'book-open', 'dumbbell', 'users', 'coffee', 'shopping-cart', 'gamepad-2', 'bed', 'heart-pulse', 'graduation-cap', 'moon', 'sun',
  'house', 'plane', 'wallet', 'lightbulb', 'star', 'flag', 'bell', 'timer', 'leaf', 'droplets', 'party-popper', 'trophy', 'target', 'globe', 'languages', 'palette',
  'sparkles', 'user', 'file-text', 'flower-2', 'snowflake', 'cloud-sun', 'sunrise', 'clock', ...EXTRA_ICONS])];
export const brush = (id) => get(brushes).find((b) => b.id === id);

export const weekdayIndex = (iso) => (noon(iso).getUTCDay() + 1) % 7;

export function blocksOn(cells, iso) {
  const d = weekdayIndex(iso), done = get(wdone), out = [];
  let h = 0;
  while (h < 24) {
    const id = cells[d + '-' + h];
    if (!id) { h++; continue; }
    let e = h; while (cells[d + '-' + (e + 1)] === id) e++;
    const key = iso + '|' + id + '|' + h;
    out.push({ key, id, start: h, dur: e - h + 1, title: brush(id)?.name || '؟', isDone: !!done[key] });
    h = e + 1;
  }
  return out;
}

export const toggleDone = (key) => wdone.update((o) => { const n = { ...o }; if (n[key]) delete n[key]; else n[key] = true; return n; });

export function paint(keys, id) {
  week.update((w) => { const n = { ...w }; for (const k of keys) { if (id) n[k] = id; else delete n[k]; } return n; });
  if (!id) locked.update((l) => { const n = { ...l }; for (const k of keys) delete n[k]; return n; });
}
export const clearBrush = (id) => {
  const gone = Object.entries(get(week)).filter(([, v]) => v === id).map(([k]) => k);
  paint(gone, 0);
};

export function toggleLock(keys) {
  const w = get(week), l = get(locked);
  const filled = keys.filter((k) => w[k]);
  if (!filled.length) return;
  const all = filled.every((k) => l[k]);
  locked.update((o) => { const n = { ...o }; for (const k of filled) { if (all) delete n[k]; else n[k] = true; } return n; });
}
export const lockBrush = (id, on) => {
  const keys = Object.entries(get(week)).filter(([, v]) => v === id).map(([k]) => k);
  locked.update((o) => { const n = { ...o }; for (const k of keys) { if (on) n[k] = true; else delete n[k]; } return n; });
};

export function rollWeek(iso) {
  const ws = weekStart(iso), cur = get(weekOf);
  if (cur === ws) return;
  if (cur) {
    const w = get(week), l = get(locked);
    prevWeek.set({ of: cur, cells: w });
    week.set(Object.fromEntries(Object.entries(w).filter(([k]) => l[k])));
    wdone.set({});
  }
  weekOf.set(ws);
}
export const restorePrevWeek = () => { const p = get(prevWeek); if (p) week.set({ ...get(week), ...Object.fromEntries(Object.entries(p.cells).filter(([k]) => !get(week)[k])) }); };

export function ink(hex) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex || '');
  if (!m) return '#fff';
  const n = parseInt(m[1], 16), r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  return (0.299 * r + 0.587 * g + 0.114 * b) > 160 ? '#111' : '#fff';
}
